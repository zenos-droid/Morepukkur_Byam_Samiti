import { FeeSetting, MonthlyDue, PaymentBreakdownItem, readDB, writeDB } from './db.js';

export const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Returns the base fee applicable for a given monthKey (YYYY-MM)
 * based on the fee settings history.
 */
export function getBaseFeeForMonth(monthKey: string): number {
  const db = readDB();
  const sortedSettings = [...db.feeSettings].sort((a, b) =>
    b.effectiveFrom.localeCompare(a.effectiveFrom)
  );

  for (const setting of sortedSettings) {
    if (monthKey >= setting.effectiveFrom) {
      return setting.baseFee;
    }
  }

  // Fallback to default ₹200
  return 200;
}

/**
 * Gets the current active base fee
 */
export function getCurrentBaseFee(): number {
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return getBaseFeeForMonth(currentMonthKey);
}

/**
 * Calculates late fine for a specific month obligation when paid on `paymentDate`.
 * Rule:
 * - Days 1 to 15: Fine = 0
 * - Days 16 onwards: Fine = (Day - 15) * 10
 * - If paying for a past month (e.g. paying July when current month is August):
 *   The entire late period of that month applies (capped at month length - 15, e.g. (30-15)*10 = ₹150)
 */
export function calculateFineForMonth(
  monthKey: string,
  paymentDate: Date = new Date()
): { fine: number; lateDays: number; reason: string } {
  const [yearStr, monthStr] = monthKey.split('-');
  const dueYear = parseInt(yearStr, 10);
  const dueMonth = parseInt(monthStr, 10);

  const currentYear = paymentDate.getFullYear();
  const currentMonth = paymentDate.getMonth() + 1;
  const currentDay = paymentDate.getDate();

  // If due month is in the future (advance payment)
  if (dueYear > currentYear || (dueYear === currentYear && dueMonth > currentMonth)) {
    return { fine: 0, lateDays: 0, reason: 'Advance payment (No fine)' };
  }

  // If due month is the CURRENT month
  if (dueYear === currentYear && dueMonth === currentMonth) {
    if (currentDay <= 15) {
      return { fine: 0, lateDays: 0, reason: 'Within 1st-15th grace period' };
    } else {
      const lateDays = currentDay - 15;
      const fine = lateDays * 10;
      return {
        fine,
        lateDays,
        reason: `${lateDays} days late past the 15th (₹10/day)`,
      };
    }
  }

  // If due month is a PREVIOUS month (past overdue)
  const daysInDueMonth = new Date(dueYear, dueMonth, 0).getDate();
  const lateDays = Math.max(0, daysInDueMonth - 15);
  const fine = lateDays * 10;

  return {
    fine,
    lateDays,
    reason: `Overdue previous month (${lateDays} days fine applied: ₹${fine})`,
  };
}

/**
 * Calculates complete outstanding dues breakdown for a member as of now
 */
export function computeMemberDuesSummary(
  userId: string,
  asOfDate: Date = new Date()
): {
  unpaidDues: MonthlyDue[];
  breakdown: PaymentBreakdownItem[];
  totalBaseFee: number;
  totalFine: number;
  totalAmount: number;
  hasUnpaidPreviousMonths: boolean;
  currentMonthStatus: 'PAID' | 'UNPAID' | 'NOT_DUE';
} {
  const db = readDB();
  const currentYear = asOfDate.getFullYear();
  const currentMonth = asOfDate.getMonth() + 1;
  const currentMonthKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

  // Find all unpaid dues for this user, sorted chronologically (oldest first)
  const memberDues = db.monthlyDues
    .filter((d) => d.userId === userId)
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  const currentDue = memberDues.find((d) => d.monthKey === currentMonthKey);
  const currentMonthStatus = currentDue
    ? currentDue.status === 'PAID'
      ? 'PAID'
      : 'UNPAID'
    : 'NOT_DUE';

  const unpaidDues = memberDues.filter((d) => d.status === 'UNPAID');

  let totalBaseFee = 0;
  let totalFine = 0;

  const breakdown: PaymentBreakdownItem[] = unpaidDues.map((due) => {
    const baseFee = due.baseFeeSnapshot || getBaseFeeForMonth(due.monthKey);
    const { fine, lateDays } = calculateFineForMonth(due.monthKey, asOfDate);
    const total = baseFee + fine;

    totalBaseFee += baseFee;
    totalFine += fine;

    return {
      monthKey: due.monthKey,
      monthName: `${MONTH_NAMES[due.month]} ${due.year}`,
      baseFee,
      fine,
      total,
      lateDays,
    };
  });

  const totalAmount = totalBaseFee + totalFine;
  const hasUnpaidPreviousMonths = unpaidDues.some((d) => d.monthKey < currentMonthKey);

  return {
    unpaidDues,
    breakdown,
    totalBaseFee,
    totalFine,
    totalAmount,
    hasUnpaidPreviousMonths,
    currentMonthStatus,
  };
}

/**
 * Ensures monthly dues records exist for all active members up to the given month
 */
export function syncMonthlyDuesForActiveMembers(targetDate: Date = new Date()): void {
  const db = readDB();
  const targetYear = targetDate.getFullYear();
  const targetMonth = targetDate.getMonth() + 1;

  let changesMade = false;

  db.users.forEach((user) => {
    if (user.role !== 'MEMBER' || user.status !== 'ACTIVE') return;

    const [joinYearStr, joinMonthStr] = user.joinDate.split('-');
    const joinYear = parseInt(joinYearStr, 10);
    const joinMonth = parseInt(joinMonthStr, 10);

    for (let y = joinYear; y <= targetYear; y++) {
      const startM = y === joinYear ? joinMonth : 1;
      const endM = y === targetYear ? targetMonth : 12;

      for (let m = startM; m <= endM; m++) {
        const monthKey = `${y}-${String(m).padStart(2, '0')}`;
        const existingDue = db.monthlyDues.find(
          (due) => due.userId === user.id && due.monthKey === monthKey
        );

        if (!existingDue) {
          const baseFee = getBaseFeeForMonth(monthKey);
          db.monthlyDues.push({
            id: `due_${user.id}_${monthKey}`,
            userId: user.id,
            memberId: user.memberId,
            memberName: user.fullName,
            memberPhone: user.phoneNumber,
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
          });
          changesMade = true;
        }
      }
    }
  });

  if (changesMade) {
    writeDB(db);
  }
}
