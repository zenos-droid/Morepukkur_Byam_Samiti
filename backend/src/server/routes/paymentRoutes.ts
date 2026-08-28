import express, { Response } from 'express';
import crypto from 'crypto';
import {
  readDB,
  writeDB,
  addAuditLog,
  Payment,
  QRPaymentSession,
  MonthlyDue,
} from '../db.js';
import { authenticateToken, requireAdmin, AuthenticatedRequest } from '../auth.js';
import {
  computeMemberDuesSummary,
  calculateFineForMonth,
  getBaseFeeForMonth,
  MONTH_NAMES,
} from '../feeCalculator.js';

export const paymentRouter = express.Router();

let receiptNumberCounter = 1000;

function getNextReceiptNumber(): string {
  const db = readDB();
  const currentYear = new Date().getFullYear();
  const existingReceipts = db.payments.map((p) => {
    const parts = p.receiptNumber.split('-');
    const num = parseInt(parts[parts.length - 1], 10);
    return isNaN(num) ? 1000 : num;
  });

  const max = existingReceipts.length > 0 ? Math.max(...existingReceipts) : 1000;
  receiptNumberCounter = Math.max(receiptNumberCounter, max + 1);
  return `MBS-REC-${currentYear}-${receiptNumberCounter++}`;
}

// POST /api/payments/qr-session
// Called by Member to generate dynamic single-use payment QR session (15-min validity)
paymentRouter.post('/qr-session', authenticateToken, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.userId;
    const db = readDB();
    const user = db.users.find((u) => u.id === userId);

    if (!user || user.role !== 'MEMBER' || user.status !== 'ACTIVE') {
      res.status(403).json({ error: 'Active member account required.' });
      return;
    }

    // Invalidate any existing active QR sessions for this user to avoid stale duplicates
    const now = new Date();
    db.qrSessions.forEach((s) => {
      if (s.userId === userId && s.status === 'ACTIVE') {
        s.status = 'CANCELLED';
      }
    });

    // Compute fresh outstanding dues
    const duesSummary = computeMemberDuesSummary(userId, now);

    if (duesSummary.unpaidDues.length === 0) {
      res.status(400).json({ error: 'You have no outstanding dues to pay!' });
      return;
    }

    // Generate secure unpredictable random token
    const token = `mbs_pay_${crypto.randomBytes(18).toString('hex')}`;
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString(); // 15 minutes validity

    const newSession: QRPaymentSession = {
      id: `qrs_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      token,
      userId: user.id,
      memberId: user.memberId,
      memberName: user.fullName,
      memberPhone: user.phoneNumber,
      monthKeys: duesSummary.unpaidDues.map((d) => d.monthKey),
      breakdown: duesSummary.breakdown,
      totalBaseFee: duesSummary.totalBaseFee,
      totalFine: duesSummary.totalFine,
      totalAmount: duesSummary.totalAmount,
      status: 'ACTIVE',
      createdAt: now.toISOString(),
      expiresAt,
    };

    db.qrSessions.push(newSession);
    writeDB(db);

    res.json({
      message: 'Payment QR session created successfully',
      session: {
        id: newSession.id,
        token: newSession.token,
        memberId: newSession.memberId,
        memberName: newSession.memberName,
        monthKeys: newSession.monthKeys,
        breakdown: newSession.breakdown,
        totalBaseFee: newSession.totalBaseFee,
        totalFine: newSession.totalFine,
        totalAmount: newSession.totalAmount,
        expiresAt: newSession.expiresAt,
        status: newSession.status,
      },
    });
  } catch (err: any) {
    console.error('Error generating QR payment session:', err);
    res.status(500).json({ error: 'Failed to generate QR payment session.' });
  }
});

// GET /api/payments/qr-session/:token
// Called when Admin scans the QR code (or Member checks its status)
paymentRouter.get('/qr-session/:token', authenticateToken, (req: AuthenticatedRequest, res: Response): void => {
  const { token } = req.params;
  const db = readDB();

  const session = db.qrSessions.find((s) => s.token === token);
  if (!session) {
    res.status(404).json({ error: 'Invalid or unknown QR payment code.' });
    return;
  }

  const now = new Date();
  const isExpired = new Date(session.expiresAt) < now;

  if (session.status === 'ACTIVE' && isExpired) {
    session.status = 'EXPIRED';
    writeDB(db);
  }

  if (session.status !== 'ACTIVE') {
    res.status(400).json({
      error:
        session.status === 'EXPIRED'
          ? 'This QR code has expired. Please ask the member to generate a fresh QR code.'
          : session.status === 'USED'
          ? 'This QR code has already been used and verified.'
          : 'This QR session is no longer active.',
      status: session.status,
      session,
    });
    return;
  }

  if (req.user!.role !== 'ADMIN' && req.user!.userId !== session.userId) {
    res.status(403).json({ error: 'Access denied for this QR payment session.' });
    return;
  }

  // Recalculate up-to-the-minute fee breakdown to ensure 100% financial accuracy
  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.status !== 'ACTIVE') {
    res.status(400).json({ error: 'Member is inactive or not found.' });
    return;
  }

  const freshSummary = computeMemberDuesSummary(session.userId, now);

  res.json({
    valid: true,
    session: {
      id: session.id,
      token: session.token,
      userId: session.userId,
      memberId: session.memberId,
      memberName: session.memberName,
      memberPhone: session.memberPhone,
      monthKeys: freshSummary.unpaidDues.map((d) => d.monthKey),
      breakdown: freshSummary.breakdown,
      totalBaseFee: freshSummary.totalBaseFee,
      totalFine: freshSummary.totalFine,
      totalAmount: freshSummary.totalAmount,
      expiresAt: session.expiresAt,
      status: session.status,
    },
  });
});

// POST /api/payments/confirm-cash
// Admin scans QR code and physically confirms receiving cash in hand
paymentRouter.post('/confirm-cash', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const { token, selectedMonthKeys } = req.body;
    const adminUser = req.user!;

    if (!token) {
      res.status(400).json({ error: 'QR token is required to confirm payment.' });
      return;
    }

    const db = readDB();
    const sessionIndex = db.qrSessions.findIndex((s) => s.token === token);

    if (sessionIndex === -1) {
      res.status(404).json({ error: 'Invalid QR session token.' });
      return;
    }

    const session = db.qrSessions[sessionIndex];

    // Atomically prevent race condition: verify session is still ACTIVE
    if (session.status !== 'ACTIVE') {
      res.status(400).json({
        error: `Cannot process payment. QR session status is ${session.status}.`,
      });
      return;
    }

    const now = new Date();
    if (new Date(session.expiresAt) < now) {
      session.status = 'EXPIRED';
      writeDB(db);
      res.status(400).json({ error: 'QR session has expired. Please request a new QR.' });
      return;
    }

    const member = db.users.find((u) => u.id === session.userId);
    if (!member) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    // Determine months to settle (settling oldest first in full)
    const freshSummary = computeMemberDuesSummary(session.userId, now);
    const monthsToPay = selectedMonthKeys && Array.isArray(selectedMonthKeys) && selectedMonthKeys.length > 0
      ? freshSummary.breakdown.filter((b) => selectedMonthKeys.includes(b.monthKey))
      : freshSummary.breakdown;

    if (monthsToPay.length === 0) {
      res.status(400).json({ error: 'No unpaid dues found for this member.' });
      return;
    }

    const paymentId = `pay_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const receiptNumber = getNextReceiptNumber();
    const paymentDate = now.toISOString();

    let totalBaseFee = 0;
    let totalFine = 0;
    const paidMonthKeys: string[] = [];

    // Mark each due record as PAID with snapshot details
    monthsToPay.forEach((item) => {
      totalBaseFee += item.baseFee;
      totalFine += item.fine;
      paidMonthKeys.push(item.monthKey);

      let dueRecord = db.monthlyDues.find(
        (d) => d.userId === member.id && d.monthKey === item.monthKey
      );

      if (dueRecord) {
        dueRecord.status = 'PAID';
        dueRecord.paymentId = paymentId;
        dueRecord.paidAt = paymentDate;
        dueRecord.paidAmount = item.total;
        dueRecord.finePaid = item.fine;
        dueRecord.paymentMethod = 'CASH';
        dueRecord.confirmedByAdminId = adminUser.userId;
        dueRecord.confirmedByAdminName = adminUser.fullName;
      }
    });

    const totalAmount = totalBaseFee + totalFine;

    const newPayment: Payment = {
      id: paymentId,
      receiptNumber,
      userId: member.id,
      memberId: member.memberId,
      memberName: member.fullName,
      memberPhone: member.phoneNumber,
      monthKeys: paidMonthKeys,
      breakdown: monthsToPay,
      totalBaseFee,
      totalFine,
      totalAmount,
      paymentMethod: 'CASH',
      paymentDate,
      confirmedByAdminId: adminUser.userId,
      confirmedByAdminName: adminUser.fullName,
      status: 'COMPLETED',
      qrSessionId: session.id,
    };

    db.payments.unshift(newPayment);

    // Invalidate QR session immediately
    session.status = 'USED';
    session.usedAt = paymentDate;
    session.usedByAdminId = adminUser.userId;

    writeDB(db);

    addAuditLog(
      'PAYMENT_CONFIRMED',
      { id: adminUser.userId, name: adminUser.fullName, role: adminUser.role },
      `Confirmed cash payment of ₹${totalAmount} (${paidMonthKeys.join(', ')}) for ${member.fullName} (${member.memberId}). Receipt: ${receiptNumber}`,
      paymentId
    );

    res.json({
      message: 'Cash payment confirmed successfully!',
      payment: newPayment,
    });
  } catch (err: any) {
    console.error('Error confirming cash payment:', err);
    res.status(500).json({ error: 'Failed to confirm cash payment.' });
  }
});

// POST /api/payments/manual-cash
// Admin marks cash payment manually (e.g. member present without mobile phone)
paymentRouter.post('/manual-cash', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const { userId, monthKeys } = req.body;
    const adminUser = req.user!;

    if (!userId) {
      res.status(400).json({ error: 'Member ID is required.' });
      return;
    }

    const db = readDB();
    const member = db.users.find((u) => u.id === userId);

    if (!member) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    const now = new Date();
    const freshSummary = computeMemberDuesSummary(member.id, now);

    const monthsToPay = monthKeys && Array.isArray(monthKeys) && monthKeys.length > 0
      ? freshSummary.breakdown.filter((b) => monthKeys.includes(b.monthKey))
      : freshSummary.breakdown;

    if (monthsToPay.length === 0) {
      res.status(400).json({ error: 'No unpaid dues found for this member.' });
      return;
    }

    const paymentId = `pay_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const receiptNumber = getNextReceiptNumber();
    const paymentDate = now.toISOString();

    let totalBaseFee = 0;
    let totalFine = 0;
    const paidMonthKeys: string[] = [];

    monthsToPay.forEach((item) => {
      totalBaseFee += item.baseFee;
      totalFine += item.fine;
      paidMonthKeys.push(item.monthKey);

      let dueRecord = db.monthlyDues.find(
        (d) => d.userId === member.id && d.monthKey === item.monthKey
      );

      if (dueRecord) {
        dueRecord.status = 'PAID';
        dueRecord.paymentId = paymentId;
        dueRecord.paidAt = paymentDate;
        dueRecord.paidAmount = item.total;
        dueRecord.finePaid = item.fine;
        dueRecord.paymentMethod = 'CASH';
        dueRecord.confirmedByAdminId = adminUser.userId;
        dueRecord.confirmedByAdminName = adminUser.fullName;
      }
    });

    const totalAmount = totalBaseFee + totalFine;

    const newPayment: Payment = {
      id: paymentId,
      receiptNumber,
      userId: member.id,
      memberId: member.memberId,
      memberName: member.fullName,
      memberPhone: member.phoneNumber,
      monthKeys: paidMonthKeys,
      breakdown: monthsToPay,
      totalBaseFee,
      totalFine,
      totalAmount,
      paymentMethod: 'CASH',
      paymentDate,
      confirmedByAdminId: adminUser.userId,
      confirmedByAdminName: adminUser.fullName,
      status: 'COMPLETED',
    };

    db.payments.unshift(newPayment);
    writeDB(db);

    addAuditLog(
      'PAYMENT_CONFIRMED_MANUAL',
      { id: adminUser.userId, name: adminUser.fullName, role: adminUser.role },
      `Manually recorded cash payment of ₹${totalAmount} for ${member.fullName} (${member.memberId}). Receipt: ${receiptNumber}`,
      paymentId
    );

    res.json({
      message: 'Manual cash payment recorded successfully',
      payment: newPayment,
    });
  } catch (err: any) {
    console.error('Error recording manual payment:', err);
    res.status(500).json({ error: 'Failed to record payment.' });
  }
});

// POST /api/payments/:id/reverse
// Admin reverses/corrects an accidental payment
paymentRouter.post('/:id/reverse', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminUser = req.user!;

    if (!reason || String(reason).trim().length < 4) {
      res.status(400).json({
        error: 'Please provide a clear reason for reversing this payment record.',
      });
      return;
    }

    const db = readDB();
    const payment = db.payments.find((p) => p.id === id);

    if (!payment) {
      res.status(404).json({ error: 'Payment record not found.' });
      return;
    }

    if (payment.status === 'REVERSED') {
      res.status(400).json({ error: 'This payment has already been reversed.' });
      return;
    }

    const now = new Date().toISOString();

    // Mark payment as REVERSED
    payment.status = 'REVERSED';
    payment.reversedAt = now;
    payment.reversedByAdminId = adminUser.userId;
    payment.reversedByAdminName = adminUser.fullName;
    payment.reversalReason = String(reason).trim();

    // Revert associated monthly dues back to UNPAID
    db.monthlyDues.forEach((d) => {
      if (d.paymentId === payment.id) {
        d.status = 'UNPAID';
        d.paymentId = null;
        d.paidAt = null;
        d.paidAmount = null;
        d.finePaid = null;
        d.paymentMethod = null;
        d.confirmedByAdminId = null;
        d.confirmedByAdminName = null;
      }
    });

    writeDB(db);

    addAuditLog(
      'PAYMENT_REVERSED',
      { id: adminUser.userId, name: adminUser.fullName, role: adminUser.role },
      `Reversed payment ${payment.receiptNumber} (₹${payment.totalAmount} for ${payment.memberName}). Reason: ${reason}`,
      payment.id
    );

    res.json({
      message: 'Payment reversed successfully and dues restored to Unpaid.',
      payment,
    });
  } catch (err: any) {
    console.error('Error reversing payment:', err);
    res.status(500).json({ error: 'Failed to reverse payment.' });
  }
});

// GET /api/payments
// List payments (Admin sees all, Member sees only their own)
paymentRouter.get('/', authenticateToken, (req: AuthenticatedRequest, res: Response): void => {
  const db = readDB();
  const currentUser = req.user!;
  const { memberId, monthKey, year, status, search } = req.query;

  let list = db.payments;

  if (currentUser.role === 'MEMBER') {
    list = list.filter((p) => p.userId === currentUser.userId);
  } else if (memberId) {
    list = list.filter((p) => p.userId === memberId || p.memberId === memberId);
  }

  if (monthKey) {
    list = list.filter((p) => p.monthKeys.includes(String(monthKey)));
  }

  if (year) {
    list = list.filter((p) => p.paymentDate.startsWith(String(year)));
  }

  if (status) {
    list = list.filter((p) => p.status === String(status).toUpperCase());
  }

  if (search) {
    const q = String(search).toLowerCase().trim();
    list = list.filter(
      (p) =>
        p.receiptNumber.toLowerCase().includes(q) ||
        p.memberName.toLowerCase().includes(q) ||
        p.memberId.toLowerCase().includes(q) ||
        p.memberPhone.includes(q)
    );
  }

  res.json({
    payments: list.sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
    total: list.length,
  });
});

// GET /api/payments/:id/receipt
paymentRouter.get('/:id/receipt', authenticateToken, (req: AuthenticatedRequest, res: Response): void => {
  const { id } = req.params;
  const db = readDB();
  const currentUser = req.user!;

  const payment = db.payments.find((p) => p.id === id || p.receiptNumber === id);
  if (!payment) {
    res.status(404).json({ error: 'Receipt not found.' });
    return;
  }

  if (currentUser.role === 'MEMBER' && payment.userId !== currentUser.userId) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }

  res.json({ payment });
});
