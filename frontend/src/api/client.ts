import {
  User,
  DashboardData,
  EnrichedMember,
  MemberDuesSummary,
  MonthlyDue,
  Payment,
  QRPaymentSession,
  FeeSetting,
  AuditLog,
} from '../types';

const TOKEN_KEY = 'mbs_auth_token';
const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeStoredToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `HTTP error ${res.status}`);
  }

  return data as T;
}

export const api = {
  // Auth
  login: (phoneNumber: string, password: string) =>
    request<{ token: string; user: User; message: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber, password }),
    }),

  getMe: () => request<{ user: User }>('/api/auth/me'),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  // Admin Dashboard
  getDashboard: (monthKey?: string) => {
    const query = monthKey ? `?monthKey=${encodeURIComponent(monthKey)}` : '';
    return request<DashboardData>(`/api/admin/dashboard${query}`);
  },

  // Members Management
  getMembers: (params?: { search?: string; status?: string; payment?: string; monthKey?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set('search', params.search);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.payment) searchParams.set('payment', params.payment);
    if (params?.monthKey) searchParams.set('monthKey', params.monthKey);
    return request<{ members: EnrichedMember[]; total: number; selectedMonthKey: string }>(
      `/api/members?${searchParams.toString()}`
    );
  },

  addMember: (data: { fullName: string; phoneNumber: string; password: string; joinDate?: string }) =>
    request<{ message: string; member: User }>('/api/members', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMemberDetails: (id: string) =>
    request<{
      member: User;
      duesSummary: MemberDuesSummary;
      allDues: MonthlyDue[];
      paymentHistory: Payment[];
    }>(`/api/members/${id}`),

  updateMember: (id: string, data: { fullName?: string; phoneNumber?: string; joinDate?: string; password?: string }) =>
    request<{ message: string; member: User }>(`/api/members/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  toggleMemberStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') =>
    request<{ message: string; status: 'ACTIVE' | 'INACTIVE' }>(`/api/members/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Payments & Dynamic QR
  createQRPaymentSession: () =>
    request<{ message: string; session: QRPaymentSession }>('/api/payments/qr-session', {
      method: 'POST',
    }),

  verifyQRPaymentSession: (token: string) =>
    request<{ valid: boolean; session: QRPaymentSession }>(`/api/payments/qr-session/${token}`),

  confirmCashPayment: (token: string, selectedMonthKeys?: string[]) =>
    request<{ message: string; payment: Payment }>('/api/payments/confirm-cash', {
      method: 'POST',
      body: JSON.stringify({ token, selectedMonthKeys }),
    }),

  manualCashPayment: (userId: string, monthKeys?: string[]) =>
    request<{ message: string; payment: Payment }>('/api/payments/manual-cash', {
      method: 'POST',
      body: JSON.stringify({ userId, monthKeys }),
    }),

  reversePayment: (id: string, reason: string) =>
    request<{ message: string; payment: Payment }>(`/api/payments/${id}/reverse`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  getPayments: (params?: { memberId?: string; monthKey?: string; year?: string; status?: string; search?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.memberId) searchParams.set('memberId', params.memberId);
    if (params?.monthKey) searchParams.set('monthKey', params.monthKey);
    if (params?.year) searchParams.set('year', params.year);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.search) searchParams.set('search', params.search);
    return request<{ payments: Payment[]; total: number }>(`/api/payments?${searchParams.toString()}`);
  },

  getPaymentReceipt: (id: string) => request<{ payment: Payment }>(`/api/payments/${id}/receipt`),

  // Admin Account & Fee Settings
  getAdmins: () => request<{ admins: User[] }>('/api/admin/admins'),

  addAdmin: (data: { fullName: string; phoneNumber: string; password: string }) =>
    request<{ message: string; admin: User }>('/api/admin/admins', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  toggleAdminStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') =>
    request<{ message: string; status: 'ACTIVE' | 'INACTIVE' }>(`/api/admin/admins/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getFeeSettings: () => request<{ currentBaseFee: number; feeSettings: FeeSetting[] }>('/api/admin/fee-settings'),

  updateFeeSetting: (baseFee: number, effectiveFrom: string) =>
    request<{ message: string; feeSetting: FeeSetting }>('/api/admin/fee-settings', {
      method: 'POST',
      body: JSON.stringify({ baseFee, effectiveFrom }),
    }),

  getAuditLogs: (limit?: number) =>
    request<{ logs: AuditLog[]; total: number }>(`/api/admin/audit-logs?limit=${limit || 50}`),
};
