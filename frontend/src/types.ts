export interface User {
  id: string;
  phoneNumber: string;
  fullName: string;
  role: 'ADMIN' | 'MEMBER';
  status: 'ACTIVE' | 'INACTIVE';
  memberId: string;
  joinDate: string;
  createdAt?: string;
}

export interface PaymentBreakdownItem {
  monthKey: string;
  monthName: string;
  baseFee: number;
  fine: number;
  total: number;
  lateDays: number;
}

export interface MonthlyDue {
  id: string;
  userId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  month: number;
  year: number;
  monthKey: string;
  baseFeeSnapshot: number;
  status: 'UNPAID' | 'PAID';
  paymentId: string | null;
  paidAt: string | null;
  paidAmount: number | null;
  finePaid: number | null;
  paymentMethod: 'CASH' | 'ONLINE' | null;
  confirmedByAdminId: string | null;
  confirmedByAdminName: string | null;
}

export interface MemberDuesSummary {
  unpaidDues: MonthlyDue[];
  breakdown: PaymentBreakdownItem[];
  totalBaseFee: number;
  totalFine: number;
  totalAmount: number;
  hasUnpaidPreviousMonths: boolean;
  currentMonthStatus: 'PAID' | 'UNPAID' | 'NOT_DUE';
}

export interface Payment {
  id: string;
  receiptNumber: string;
  userId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  monthKeys: string[];
  breakdown: PaymentBreakdownItem[];
  totalBaseFee: number;
  totalFine: number;
  totalAmount: number;
  paymentMethod: 'CASH' | 'ONLINE';
  paymentDate: string;
  confirmedByAdminId: string;
  confirmedByAdminName: string;
  status: 'COMPLETED' | 'REVERSED';
  reversedAt?: string;
  reversedByAdminId?: string;
  reversedByAdminName?: string;
  reversalReason?: string;
  qrSessionId?: string;
}

export interface QRPaymentSession {
  id: string;
  token: string;
  memberId: string;
  memberName: string;
  memberPhone?: string;
  monthKeys: string[];
  breakdown: PaymentBreakdownItem[];
  totalBaseFee: number;
  totalFine: number;
  totalAmount: number;
  expiresAt: string;
  status: 'ACTIVE' | 'USED' | 'EXPIRED' | 'CANCELLED';
}

export interface DashboardMetrics {
  totalMembers: number;
  paidMembers: number;
  unpaidMembers: number;
  totalCollectedThisMonth: number;
  totalPendingThisMonth: number;
  totalPendingAllTime: number;
  currentBaseFee: number;
}

export interface CollectionGraphItem {
  month: number;
  monthName: string;
  fullName: string;
  monthKey: string;
  collected: number;
  paidCount: number;
  unpaidCount: number;
}

export interface UnpaidMemberQuickItem {
  userId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  monthKey: string;
  baseFee: number;
}

export interface DashboardData {
  selectedMonthKey: string;
  selectedMonthName: string;
  metrics: DashboardMetrics;
  monthlyCollectionGraph: CollectionGraphItem[];
  recentPayments: Payment[];
  unpaidMembersList: UnpaidMemberQuickItem[];
}

export interface EnrichedMember {
  id: string;
  phoneNumber: string;
  fullName: string;
  status: 'ACTIVE' | 'INACTIVE';
  memberId: string;
  joinDate: string;
  createdAt: string;
  monthPaymentStatus: 'PAID' | 'UNPAID' | 'NOT_DUE';
  unpaidMonthsCount: number;
  totalPendingAmount: number;
  hasUnpaidPreviousMonths: boolean;
}

export interface FeeSetting {
  id: string;
  baseFee: number;
  effectiveFrom: string;
  changedByAdminId: string;
  changedByAdminName: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  targetId?: string;
  details: string;
  timestamp: string;
}
