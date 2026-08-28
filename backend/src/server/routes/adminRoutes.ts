import express, { Response } from 'express';
import bcrypt from 'bcryptjs';
import { readDB, writeDB, addAuditLog, User, FeeSetting } from '../db.js';
import { authenticateToken, requireAdmin, AuthenticatedRequest } from '../auth.js';
import {
  computeMemberDuesSummary,
  syncMonthlyDuesForActiveMembers,
  MONTH_NAMES,
  getBaseFeeForMonth,
} from '../feeCalculator.js';

export const adminRouter = express.Router();

// GET /api/admin/dashboard
// Overview metrics for specified monthKey (or current month)
adminRouter.get('/dashboard', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  syncMonthlyDuesForActiveMembers();
  const db = readDB();

  const now = new Date();
  const defaultMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const selectedMonthKey = req.query.monthKey ? String(req.query.monthKey) : defaultMonthKey;
  const [yearStr, monthStr] = selectedMonthKey.split('-');
  const selectedYear = parseInt(yearStr, 10);
  const selectedMonth = parseInt(monthStr, 10);

  // Active members
  const activeMembers = db.users.filter((u) => u.role === 'MEMBER' && u.status === 'ACTIVE');
  const totalMembersCount = activeMembers.length;

  // Dues for the selected month for active members
  const monthDues = db.monthlyDues.filter(
    (d) =>
      d.monthKey === selectedMonthKey &&
      activeMembers.some((m) => m.id === d.userId)
  );

  const paidMembersDues = monthDues.filter((d) => d.status === 'PAID');
  const unpaidMembersDues = monthDues.filter((d) => d.status === 'UNPAID');

  const paidMembersCount = paidMembersDues.length;
  const unpaidMembersCount = unpaidMembersDues.length;

  // Collections made for this month
  const totalCollectedThisMonth = paidMembersDues.reduce(
    (sum, d) => sum + (d.paidAmount || d.baseFeeSnapshot),
    0
  );

  // Total pending amount for this month
  const totalPendingThisMonth = unpaidMembersDues.reduce((sum, d) => {
    const summary = computeMemberDuesSummary(d.userId, now);
    const currentBreakdown = summary.breakdown.find((item) => item.monthKey === selectedMonthKey);
    return sum + (currentBreakdown?.total || d.baseFeeSnapshot);
  }, 0);

  // Total outstanding dues across ALL historical months for active members, including fines.
  const totalPendingAllTime = activeMembers.reduce(
    (sum, member) => sum + computeMemberDuesSummary(member.id, now).totalAmount,
    0
  );

  // Monthly collection graph for the selected year (Months 1 to 12)
  const monthlyCollectionGraph = [];
  for (let m = 1; m <= 12; m++) {
    const key = `${selectedYear}-${String(m).padStart(2, '0')}`;
    const paidInMonth = db.monthlyDues.filter(
      (d) => d.monthKey === key && d.status === 'PAID'
    );
    const collected = paidInMonth.reduce(
      (sum, d) => sum + (d.paidAmount || d.baseFeeSnapshot),
      0
    );
    const paidCount = paidInMonth.length;
    const unpaidCount = db.monthlyDues.filter(
      (d) => d.monthKey === key && d.status === 'UNPAID' && activeMembers.some((u) => u.id === d.userId)
    ).length;

    monthlyCollectionGraph.push({
      month: m,
      monthName: MONTH_NAMES[m].substring(0, 3),
      fullName: `${MONTH_NAMES[m]} ${selectedYear}`,
      monthKey: key,
      collected,
      paidCount,
      unpaidCount,
    });
  }

  // Recent 10 payments
  const recentPayments = [...db.payments]
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
    .slice(0, 10);

  // Unpaid member quick list
  const unpaidMembersList = unpaidMembersDues.map((d) => ({
    userId: d.userId,
    memberId: d.memberId,
    memberName: d.memberName,
    memberPhone: d.memberPhone,
    monthKey: d.monthKey,
    baseFee: d.baseFeeSnapshot,
  }));

  res.json({
    selectedMonthKey,
    selectedMonthName: `${MONTH_NAMES[selectedMonth]} ${selectedYear}`,
    metrics: {
      totalMembers: totalMembersCount,
      paidMembers: paidMembersCount,
      unpaidMembers: unpaidMembersCount,
      totalCollectedThisMonth,
      totalPendingThisMonth,
      totalPendingAllTime,
      currentBaseFee: getBaseFeeForMonth(selectedMonthKey),
    },
    monthlyCollectionGraph,
    recentPayments,
    unpaidMembersList,
  });
});

// GET /api/admin/admins (List all admins)
adminRouter.get('/admins', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  const db = readDB();
  const admins = db.users
    .filter((u) => u.role === 'ADMIN')
    .map((a) => ({
      id: a.id,
      phoneNumber: a.phoneNumber,
      fullName: a.fullName,
      role: a.role,
      status: a.status,
      memberId: a.memberId,
      joinDate: a.joinDate,
      createdAt: a.createdAt,
    }));

  res.json({ admins });
});

// POST /api/admin/admins (Add new admin)
adminRouter.post('/admins', authenticateToken, requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { fullName, phoneNumber, password } = req.body;

    if (!fullName || !phoneNumber || !password) {
      res.status(400).json({ error: 'Full name, phone number, and password are required.' });
      return;
    }

    const cleanPhone = String(phoneNumber).trim();
    const cleanName = String(fullName).trim();

    if (password.length < 4) {
      res.status(400).json({ error: 'Password must be at least 4 characters.' });
      return;
    }

    const db = readDB();
    const existing = db.users.find((u) => u.phoneNumber === cleanPhone);
    if (existing) {
      res.status(400).json({ error: `Phone number ${cleanPhone} is already in use.` });
      return;
    }

    // Next admin ID e.g. MBS-A-106
    const adminNums = db.users
      .filter((u) => u.role === 'ADMIN' && u.memberId && u.memberId.startsWith('MBS-A-'))
      .map((u) => {
        const num = parseInt(u.memberId.replace('MBS-A-', ''), 10);
        return isNaN(num) ? 100 : num;
      });
    const maxAdminNum = adminNums.length > 0 ? Math.max(...adminNums) : 100;
    const newAdminId = `MBS-A-${maxAdminNum + 1}`;

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const now = new Date().toISOString();

    const newAdmin: User = {
      id: `usr_admin_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      phoneNumber: cleanPhone,
      fullName: cleanName,
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      memberId: newAdminId,
      joinDate: now.split('T')[0],
      createdAt: now,
      updatedAt: now,
    };

    db.users.push(newAdmin);
    writeDB(db);

    addAuditLog(
      'ADMIN_CREATED',
      { id: req.user!.userId, name: req.user!.fullName, role: req.user!.role },
      `Added new Administrator: ${cleanName} (${newAdminId}, Phone: ${cleanPhone})`,
      newAdmin.id
    );

    res.status(201).json({
      message: 'Admin account created successfully',
      admin: {
        id: newAdmin.id,
        phoneNumber: newAdmin.phoneNumber,
        fullName: newAdmin.fullName,
        role: newAdmin.role,
        status: newAdmin.status,
        memberId: newAdmin.memberId,
        joinDate: newAdmin.joinDate,
      },
    });
  } catch (err: any) {
    console.error('Error creating admin:', err);
    res.status(500).json({ error: 'Failed to create admin.' });
  }
});

// PATCH /api/admin/admins/:id/status (Toggle admin active/inactive with SAFEGUARD)
adminRouter.patch('/admins/:id/status', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  const { id } = req.params;
  const { status } = req.body;

  if (status !== 'ACTIVE' && status !== 'INACTIVE') {
    res.status(400).json({ error: "Status must be 'ACTIVE' or 'INACTIVE'." });
    return;
  }

  const db = readDB();
  const adminToUpdate = db.users.find((u) => u.id === id && u.role === 'ADMIN');

  if (!adminToUpdate) {
    res.status(404).json({ error: 'Admin account not found.' });
    return;
  }

  // SAFEGUARD: Cannot deactivate the last remaining active admin
  if (status === 'INACTIVE') {
    const activeAdmins = db.users.filter((u) => u.role === 'ADMIN' && u.status === 'ACTIVE');
    if (activeAdmins.length <= 1 && activeAdmins[0].id === id) {
      res.status(400).json({
        error:
          'SAFEGUARD TRIGGERED: Cannot deactivate the last remaining active administrator account. The system must always maintain at least one active administrator.',
      });
      return;
    }
  }

  adminToUpdate.status = status;
  adminToUpdate.updatedAt = new Date().toISOString();
  writeDB(db);

  addAuditLog(
    status === 'ACTIVE' ? 'ADMIN_ACTIVATED' : 'ADMIN_DEACTIVATED',
    { id: req.user!.userId, name: req.user!.fullName, role: req.user!.role },
    `Changed admin status of ${adminToUpdate.fullName} (${adminToUpdate.memberId}) to ${status}`,
    id
  );

  res.json({
    message: `Admin status updated to ${status}`,
    status: adminToUpdate.status,
  });
});

// GET /api/admin/fee-settings
adminRouter.get('/fee-settings', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  const db = readDB();
  res.json({
    currentBaseFee: getBaseFeeForMonth(new Date().toISOString().substring(0, 7)),
    feeSettings: db.feeSettings.sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom)),
  });
});

// POST /api/admin/fee-settings (Change base fee)
adminRouter.post('/fee-settings', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const { baseFee, effectiveFrom } = req.body;
    const adminUser = req.user!;

    const numFee = Number(baseFee);
    if (isNaN(numFee) || numFee <= 0) {
      res.status(400).json({ error: 'Please provide a valid positive monthly fee amount.' });
      return;
    }

    if (!effectiveFrom || !effectiveFrom.match(/^\d{4}-\d{2}$/)) {
      res.status(400).json({ error: "Effective month must be in 'YYYY-MM' format (e.g. 2026-09)." });
      return;
    }

    const db = readDB();
    const newSetting: FeeSetting = {
      id: `fee_${Date.now()}`,
      baseFee: numFee,
      effectiveFrom,
      changedByAdminId: adminUser.userId,
      changedByAdminName: adminUser.fullName,
      createdAt: new Date().toISOString(),
    };

    db.feeSettings.push(newSetting);

    // Update base fee snapshots ONLY for future/unpaid dues starting from effectiveFrom
    // (Historical payments and dues before effectiveFrom remain unchanged to preserve history)
    db.monthlyDues.forEach((d) => {
      if (d.status === 'UNPAID' && d.monthKey >= effectiveFrom) {
        d.baseFeeSnapshot = numFee;
      }
    });

    writeDB(db);

    addAuditLog(
      'FEE_CHANGED',
      { id: adminUser.userId, name: adminUser.fullName, role: adminUser.role },
      `Updated monthly base fee to ₹${numFee}, effective from ${effectiveFrom}`,
      newSetting.id
    );

    res.status(201).json({
      message: `Monthly base fee updated to ₹${numFee} effective from ${effectiveFrom}.`,
      feeSetting: newSetting,
    });
  } catch (err: any) {
    console.error('Error changing fee setting:', err);
    res.status(500).json({ error: 'Failed to update fee setting.' });
  }
});

// GET /api/admin/audit-logs
adminRouter.get('/audit-logs', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  const db = readDB();
  const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 50;
  const logs = [...db.auditLogs]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, limit);

  res.json({ logs, total: db.auditLogs.length });
});
