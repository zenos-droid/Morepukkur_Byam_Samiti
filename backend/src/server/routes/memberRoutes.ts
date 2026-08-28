import express, { Response } from 'express';
import bcrypt from 'bcryptjs';
import { readDB, writeDB, addAuditLog, User, MonthlyDue } from '../db.js';
import { authenticateToken, requireAdmin, AuthenticatedRequest } from '../auth.js';
import {
  computeMemberDuesSummary,
  getBaseFeeForMonth,
  syncMonthlyDuesForActiveMembers,
} from '../feeCalculator.js';

export const memberRouter = express.Router();

// Helper to generate next unique member ID e.g. MBS-M-1009
function generateNextMemberId(dbUsers: User[]): string {
  const memberNums = dbUsers
    .filter((u) => u.role === 'MEMBER' && u.memberId && u.memberId.startsWith('MBS-M-'))
    .map((u) => {
      const numStr = u.memberId.replace('MBS-M-', '');
      const n = parseInt(numStr, 10);
      return isNaN(n) ? 1000 : n;
    });

  const maxNum = memberNums.length > 0 ? Math.max(...memberNums) : 1000;
  return `MBS-M-${maxNum + 1}`;
}

// GET /api/members (Admin only: with search, filter by status, and payment status for given month)
memberRouter.get('/', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  syncMonthlyDuesForActiveMembers();
  const db = readDB();

  const search = req.query.search ? String(req.query.search).toLowerCase().trim() : '';
  const statusFilter = req.query.status ? String(req.query.status).toUpperCase() : 'ALL';
  const paymentFilter = req.query.payment ? String(req.query.payment).toUpperCase() : 'ALL';
  const selectedMonthKey = req.query.monthKey
    ? String(req.query.monthKey)
    : `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

  let members = db.users.filter((u) => u.role === 'MEMBER');

  // Search filter (Name, Phone, MemberID)
  if (search) {
    members = members.filter(
      (m) =>
        m.fullName.toLowerCase().includes(search) ||
        m.phoneNumber.includes(search) ||
        m.memberId.toLowerCase().includes(search)
    );
  }

  // Account status filter (ACTIVE / INACTIVE)
  if (statusFilter !== 'ALL') {
    members = members.filter((m) => m.status === statusFilter);
  }

  // Map with payment status for selectedMonthKey & overall summary
  const enrichedMembers = members.map((m) => {
    const dueForSelectedMonth = db.monthlyDues.find(
      (d) => d.userId === m.id && d.monthKey === selectedMonthKey
    );
    const summary = computeMemberDuesSummary(m.id);

    const monthPaymentStatus: 'PAID' | 'UNPAID' | 'NOT_DUE' = dueForSelectedMonth
      ? dueForSelectedMonth.status
      : 'NOT_DUE';

    return {
      id: m.id,
      phoneNumber: m.phoneNumber,
      fullName: m.fullName,
      status: m.status,
      memberId: m.memberId,
      joinDate: m.joinDate,
      createdAt: m.createdAt,
      monthPaymentStatus,
      unpaidMonthsCount: summary.unpaidDues.length,
      totalPendingAmount: summary.totalAmount,
      hasUnpaidPreviousMonths: summary.hasUnpaidPreviousMonths,
    };
  });

  // Payment status filter (PAID / UNPAID) for the selected month
  let filtered = enrichedMembers;
  if (paymentFilter === 'PAID') {
    filtered = enrichedMembers.filter((m) => m.monthPaymentStatus === 'PAID');
  } else if (paymentFilter === 'UNPAID') {
    filtered = enrichedMembers.filter(
      (m) => m.monthPaymentStatus === 'UNPAID' && m.status === 'ACTIVE'
    );
  }

  res.json({
    members: filtered,
    total: filtered.length,
    selectedMonthKey,
  });
});

// POST /api/members (Admin only: Add new member)
memberRouter.post('/', authenticateToken, requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { fullName, phoneNumber, password, joinDate } = req.body;

    if (!fullName || !phoneNumber || !password) {
      res.status(400).json({
        error: 'Full Name, Phone Number, and Password are all required.',
      });
      return;
    }

    const cleanPhone = String(phoneNumber).trim();
    const cleanName = String(fullName).trim();

    if (cleanPhone.length < 10) {
      res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
      return;
    }

    if (password.length < 4) {
      res.status(400).json({ error: 'Password must be at least 4 characters.' });
      return;
    }

    const db = readDB();

    // Verify phone uniqueness across all users
    const existing = db.users.find((u) => u.phoneNumber === cleanPhone);
    if (existing) {
      res.status(400).json({
        error: `A user with phone number ${cleanPhone} already exists (${existing.fullName}, ${existing.role}).`,
      });
      return;
    }

    const now = new Date();
    const resolvedJoinDate =
      joinDate && typeof joinDate === 'string' && joinDate.match(/^\d{4}-\d{2}-\d{2}$/)
        ? joinDate
        : now.toISOString().split('T')[0];

    const nextMemberId = generateNextMemberId(db.users);
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUserId = `usr_mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const createdAt = now.toISOString();

    const newUser: User = {
      id: newUserId,
      phoneNumber: cleanPhone,
      fullName: cleanName,
      passwordHash,
      role: 'MEMBER',
      status: 'ACTIVE',
      memberId: nextMemberId,
      joinDate: resolvedJoinDate,
      createdAt,
      updatedAt: createdAt,
    };

    db.users.push(newUser);

    // Automatically generate dues for the new member from join date to current month
    const [joinYearStr, joinMonthStr] = resolvedJoinDate.split('-');
    const joinYear = parseInt(joinYearStr, 10);
    const joinMonth = parseInt(joinMonthStr, 10);
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    for (let y = joinYear; y <= currentYear; y++) {
      const startM = y === joinYear ? joinMonth : 1;
      const endM = y === currentYear ? currentMonth : 12;

      for (let m = startM; m <= endM; m++) {
        const monthKey = `${y}-${String(m).padStart(2, '0')}`;
        const baseFee = getBaseFeeForMonth(monthKey);

        const due: MonthlyDue = {
          id: `due_${newUserId}_${monthKey}`,
          userId: newUserId,
          memberId: nextMemberId,
          memberName: cleanName,
          memberPhone: cleanPhone,
          month: m,
          year: y,
          monthKey,
          baseFeeSnapshot: baseFee,
          status: 'UNPAID',
          paymentId: null,
          paidAt: null,
          paidAmount: null,
          finePaid: null,
          paymentMethod: null,
          confirmedByAdminId: null,
          confirmedByAdminName: null,
        };

        db.monthlyDues.push(due);
      }
    }

    writeDB(db);

    addAuditLog(
      'MEMBER_CREATED',
      { id: req.user!.userId, name: req.user!.fullName, role: req.user!.role },
      `Added new member: ${cleanName} (${nextMemberId}, Phone: ${cleanPhone})`,
      newUserId
    );

    res.status(201).json({
      message: 'Member created successfully',
      member: {
        id: newUser.id,
        phoneNumber: newUser.phoneNumber,
        fullName: newUser.fullName,
        role: newUser.role,
        status: newUser.status,
        memberId: newUser.memberId,
        joinDate: newUser.joinDate,
        createdAt: newUser.createdAt,
      },
    });
  } catch (err: any) {
    console.error('Create member error:', err);
    res.status(500).json({ error: 'Failed to create member.' });
  }
});

// GET /api/members/:id (Admin or Member themselves)
memberRouter.get('/:id', authenticateToken, (req: AuthenticatedRequest, res: Response): void => {
  const { id } = req.params;
  const currentUser = req.user!;

  if (currentUser.role !== 'ADMIN' && currentUser.userId !== id) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }

  syncMonthlyDuesForActiveMembers();
  const db = readDB();
  const member = db.users.find((u) => u.id === id);

  if (!member) {
    res.status(404).json({ error: 'Member not found.' });
    return;
  }

  const duesSummary = computeMemberDuesSummary(member.id);
  const memberDues = db.monthlyDues
    .filter((d) => d.userId === member.id)
    .sort((a, b) => b.monthKey.localeCompare(a.monthKey));

  const memberPayments = db.payments
    .filter((p) => p.userId === member.id)
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  res.json({
    member: {
      id: member.id,
      phoneNumber: member.phoneNumber,
      fullName: member.fullName,
      role: member.role,
      status: member.status,
      memberId: member.memberId,
      joinDate: member.joinDate,
      createdAt: member.createdAt,
    },
    duesSummary,
    allDues: memberDues,
    paymentHistory: memberPayments,
  });
});

// PUT /api/members/:id (Admin only: Edit member details)
memberRouter.put('/:id', authenticateToken, requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { fullName, phoneNumber, joinDate, password } = req.body;

    const db = readDB();
    const userIndex = db.users.findIndex((u) => u.id === id);

    if (userIndex === -1) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    const member = db.users[userIndex];

    if (phoneNumber && phoneNumber !== member.phoneNumber) {
      const existing = db.users.find((u) => u.phoneNumber === phoneNumber && u.id !== id);
      if (existing) {
        res.status(400).json({ error: `Phone number ${phoneNumber} is already used by another user.` });
        return;
      }
      member.phoneNumber = String(phoneNumber).trim();
    }

    if (fullName) {
      member.fullName = String(fullName).trim();
      // Update memberName on dues & payments
      db.monthlyDues.forEach((d) => {
        if (d.userId === id) {
          d.memberName = member.fullName;
          d.memberPhone = member.phoneNumber;
        }
      });
      db.payments.forEach((p) => {
        if (p.userId === id) {
          p.memberName = member.fullName;
          p.memberPhone = member.phoneNumber;
        }
      });
    }

    if (joinDate && joinDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      member.joinDate = joinDate;
    }

    if (password && password.trim().length >= 4) {
      const salt = await bcrypt.genSalt(10);
      member.passwordHash = await bcrypt.hash(password.trim(), salt);
    }

    member.updatedAt = new Date().toISOString();
    writeDB(db);

    addAuditLog(
      'MEMBER_UPDATED',
      { id: req.user!.userId, name: req.user!.fullName, role: req.user!.role },
      `Updated member details for ${member.fullName} (${member.memberId})`,
      id
    );

    res.json({
      message: 'Member updated successfully',
      member: {
        id: member.id,
        phoneNumber: member.phoneNumber,
        fullName: member.fullName,
        role: member.role,
        status: member.status,
        memberId: member.memberId,
        joinDate: member.joinDate,
      },
    });
  } catch (err: any) {
    console.error('Update member error:', err);
    res.status(500).json({ error: 'Failed to update member.' });
  }
});

// PATCH /api/members/:id/status (Admin only: Toggle Active/Inactive)
memberRouter.patch('/:id/status', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  const { id } = req.params;
  const { status } = req.body;

  if (status !== 'ACTIVE' && status !== 'INACTIVE') {
    res.status(400).json({ error: "Status must be 'ACTIVE' or 'INACTIVE'." });
    return;
  }

  const db = readDB();
  const user = db.users.find((u) => u.id === id);

  if (!user) {
    res.status(404).json({ error: 'Member not found.' });
    return;
  }

  user.status = status;
  user.updatedAt = new Date().toISOString();
  writeDB(db);

  addAuditLog(
    status === 'ACTIVE' ? 'MEMBER_ACTIVATED' : 'MEMBER_DEACTIVATED',
    { id: req.user!.userId, name: req.user!.fullName, role: req.user!.role },
    `Changed status of ${user.fullName} (${user.memberId}) to ${status}`,
    id
  );

  res.json({
    message: `Member status updated to ${status}`,
    status: user.status,
  });
});
