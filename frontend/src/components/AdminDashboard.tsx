import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { DashboardData, Payment, UnpaidMemberQuickItem } from '../types';
import {
  Users,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  TrendingUp,
  QrCode,
  Search,
  Calendar,
  ArrowUpRight,
  Receipt,
  RotateCcw,
  Loader2,
  Eye,
  PlusCircle,
} from 'lucide-react';
import { ReceiptModal } from './ReceiptModal';

interface AdminDashboardProps {
  onOpenScanner: () => void;
  onNavigateToMembers: (filter?: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onOpenScanner,
  onNavigateToMembers,
}) => {
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(currentMonthKey);
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [selectedReceipt, setSelectedReceipt] = useState<Payment | null>(null);
  const [reversalTarget, setReversalTarget] = useState<Payment | null>(null);
  const [reversalReason, setReversalReason] = useState<string>('');
  const [isReversing, setIsReversing] = useState<boolean>(false);
  const [manualPayTarget, setManualPayTarget] = useState<UnpaidMemberQuickItem | null>(null);
  const [isManualPaying, setIsManualPaying] = useState<boolean>(false);

  const fetchDashboard = async (monthKey: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.getDashboard(monthKey);
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(selectedMonthKey);
  }, [selectedMonthKey]);

  // Handle Reversing a payment
  const handleConfirmReversal = async () => {
    if (!reversalTarget || !reversalReason.trim()) return;
    setIsReversing(true);
    try {
      await api.reversePayment(reversalTarget.id, reversalReason.trim());
      setReversalTarget(null);
      setReversalReason('');
      fetchDashboard(selectedMonthKey);
    } catch (err: any) {
      alert(err.message || 'Failed to reverse payment.');
    } finally {
      setIsReversing(false);
    }
  };

  // Handle Direct Manual Cash Payment
  const handleConfirmManualPayment = async () => {
    if (!manualPayTarget) return;
    setIsManualPaying(true);
    try {
      const res = await api.manualCashPayment(manualPayTarget.userId, [manualPayTarget.monthKey]);
      setManualPayTarget(null);
      setSelectedReceipt(res.payment);
      fetchDashboard(selectedMonthKey);
    } catch (err: any) {
      alert(err.message || 'Failed to record payment.');
    } finally {
      setIsManualPaying(false);
    }
  };

  // Month selector options
  const monthOptions = [
    { key: '2026-08', label: 'August 2026 (Current)' },
    { key: '2026-07', label: 'July 2026' },
    { key: '2026-06', label: 'June 2026' },
    { key: '2026-05', label: 'May 2026' },
    { key: '2026-04', label: 'April 2026' },
    { key: '2026-03', label: 'March 2026' },
    { key: '2026-02', label: 'February 2026' },
    { key: '2026-01', label: 'January 2026' },
  ];

  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[450px]">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">
            Loading MOREPUKUR BYAM SAMITI analytics...
          </p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-sm max-w-lg mx-auto my-8 space-y-3">
        <p className="font-bold">Error loading dashboard</p>
        <p className="text-xs">{error}</p>
        <button
          onClick={() => fetchDashboard(selectedMonthKey)}
          className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-xl cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const { metrics, monthlyCollectionGraph, recentPayments, unpaidMembersList } = data;
  const paidPercent =
    metrics.totalMembers > 0 ? Math.round((metrics.paidMembers / metrics.totalMembers) * 100) : 0;

  // Max collected in graph for scaling bars
  const maxCollection = Math.max(...monthlyCollectionGraph.map((g) => g.collected), 500);

  return (
    <div id="admin-dashboard-container" className="space-y-6">
      {/* Top Header: Title, Tagline, Month Selector, and Quick Scan */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">
              Club Financial Dashboard
            </h2>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              Live Real-Time
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Base fee applicable: <span className="font-bold text-slate-800">₹{metrics.currentBaseFee}/month</span> • Normal payment window: 1st–15th (₹10/day fine after 15th)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Month Selector */}
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
            <Calendar className="w-4 h-4 text-slate-500" />
            <select
              id="select-dashboard-month"
              value={selectedMonthKey}
              onChange={(e) => setSelectedMonthKey(e.target.value)}
              className="bg-transparent font-bold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              {monthOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Scan Button */}
          <button
            id="btn-dashboard-scan-qr"
            onClick={onOpenScanner}
            className="px-4 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-2 shadow-md shadow-emerald-700/20 transition cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            <span>Scan Cash Payment QR</span>
          </button>
        </div>
      </div>

      {/* 6 Key Real-Time Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {/* Total Members */}
        <div
          onClick={() => onNavigateToMembers('ALL')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-slate-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Members</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900">{metrics.totalMembers}</div>
          <div className="text-[10px] text-slate-500 mt-1">Active gym members</div>
        </div>

        {/* Paid This Month */}
        <div
          onClick={() => onNavigateToMembers('PAID')}
          className="bg-white p-4 rounded-2xl border border-emerald-200/80 shadow-xs hover:border-emerald-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-emerald-700 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Paid This Month</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700">{metrics.paidMembers}</div>
          <div className="text-[10px] font-semibold text-emerald-600 mt-1">
            {paidPercent}% collected
          </div>
        </div>

        {/* Unpaid This Month */}
        <div
          onClick={() => onNavigateToMembers('UNPAID')}
          className="bg-white p-4 rounded-2xl border border-amber-200 shadow-xs hover:border-amber-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-amber-700 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Unpaid Members</span>
            <AlertCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-700">{metrics.unpaidMembers}</div>
          <div className="text-[10px] font-semibold text-amber-600 mt-1">
            {100 - paidPercent}% pending
          </div>
        </div>

        {/* Month Collection */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Month Collection</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            ₹{metrics.totalCollectedThisMonth}
          </div>
          <div className="text-[10px] text-slate-500 mt-1">{data.selectedMonthName}</div>
        </div>

        {/* Month Pending */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Month Pending</span>
            <IndianRupee className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-700">
            ₹{metrics.totalPendingThisMonth}
          </div>
          <div className="text-[10px] text-amber-600 mt-1">{metrics.unpaidMembers} members due</div>
        </div>

        {/* Total All-Time Outstanding */}
        <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Pending Dues</span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-300">
            ₹{metrics.totalPendingAllTime}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Across all unpaid months</div>
        </div>
      </div>

      {/* Monthly Collection Trend Graph (Year 2026 Jan - Dec) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900">
              Monthly Fee Collection Trend (2026)
            </h3>
            <p className="text-[11px] text-slate-500">
              Month-by-month cash collections and fee settlement volume
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-slate-600">
              <span className="w-3 h-3 rounded-xs bg-emerald-600" />
              <span>Collected (₹)</span>
            </div>
          </div>
        </div>

        {/* Bar Chart Visualizer */}
        <div className="grid grid-cols-12 gap-1 sm:gap-2 items-end h-44 pt-6 border-b border-slate-100">
          {monthlyCollectionGraph.map((item) => {
            const heightPercent =
              item.collected > 0 ? Math.round((item.collected / maxCollection) * 100) : 4;
            const isSelected = item.monthKey === selectedMonthKey;

            return (
              <div
                key={item.month}
                onClick={() => setSelectedMonthKey(item.monthKey)}
                className={`group relative flex flex-col items-center justify-end h-full cursor-pointer transition p-1 rounded-lg ${
                  isSelected ? 'bg-emerald-50/80 ring-1 ring-emerald-300' : 'hover:bg-slate-50'
                }`}
              >
                {/* Tooltip on Hover */}
                <div className="opacity-0 group-hover:opacity-100 pointer-events-none absolute -top-12 z-20 bg-slate-900 text-white text-[10px] font-semibold py-1 px-2 rounded shadow-lg whitespace-nowrap transition">
                  <div>{item.fullName}</div>
                  <div className="text-emerald-400">₹{item.collected} ({item.paidCount} Paid)</div>
                </div>

                {/* Amount Label */}
                {item.collected > 0 && (
                  <span className="text-[9px] font-bold text-slate-600 mb-1 hidden sm:block">
                    ₹{item.collected}
                  </span>
                )}

                {/* The Bar */}
                <div
                  style={{ height: `${Math.max(heightPercent, 6)}%` }}
                  className={`w-full max-w-[28px] rounded-t-md transition-all ${
                    isSelected
                      ? 'bg-emerald-600 shadow-md shadow-emerald-700/30'
                      : item.collected > 0
                      ? 'bg-emerald-500/80 group-hover:bg-emerald-600'
                      : 'bg-slate-200'
                  }`}
                />

                {/* Month Name */}
                <span
                  className={`text-[10px] font-bold mt-2 uppercase ${
                    isSelected ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {item.monthName}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Layout: Quick Unpaid Members Table & Recent Payments Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Unpaid Members Action Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <span>Unpaid Members for {data.selectedMonthName}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  {unpaidMembersList.length}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Direct manual collection or verification for {data.selectedMonthName}
              </p>
            </div>
            <button
              onClick={() => onNavigateToMembers('UNPAID')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {unpaidMembersList.length === 0 ? (
            <div className="p-8 text-center bg-emerald-50/50 rounded-xl border border-emerald-100 space-y-1">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-xs font-bold text-emerald-900">All Members Paid!</p>
              <p className="text-[11px] text-emerald-700">
                There are no unpaid dues for {data.selectedMonthName}.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {unpaidMembersList.map((m, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{m.memberName}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {m.memberId} • {m.memberPhone}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">₹{m.baseFee}</span>
                    <button
                      id={`btn-manual-pay-${m.memberId}`}
                      onClick={() => setManualPayTarget(m)}
                      className="px-2.5 py-1 text-[11px] font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition cursor-pointer"
                    >
                      Receive Cash
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Payment Receipts Feed */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Recent Payment Records</h3>
              <p className="text-[11px] text-slate-500">
                Latest cash payments and digital receipts issued
              </p>
            </div>
          </div>

          {recentPayments.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl text-slate-500 text-xs">
              No payments recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {recentPayments.map((p) => {
                const isReversed = p.status === 'REVERSED';
                return (
                  <div
                    key={p.id}
                    className={`py-3 flex items-center justify-between text-xs ${
                      isReversed ? 'opacity-60 bg-rose-50/30 px-2 rounded-lg' : ''
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{p.memberName}</span>
                        {isReversed ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-100 text-rose-700">
                            REVERSED
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                            PAID CASH
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {p.receiptNumber} • {new Date(p.paymentDate).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-black text-slate-900 text-sm">₹{p.totalAmount}</span>
                      <button
                        id={`btn-view-receipt-${p.id}`}
                        onClick={() => setSelectedReceipt(p)}
                        title="View Receipt"
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                      </button>

                      {!isReversed && (
                        <button
                          id={`btn-reverse-payment-${p.id}`}
                          onClick={() => setReversalTarget(p)}
                          title="Reverse / Correct Mistake"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 transition cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal: View Receipt */}
      {selectedReceipt && (
        <ReceiptModal payment={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      )}

      {/* Modal: Reverse Payment */}
      {reversalTarget && (
        <div
          id="reversal-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setReversalTarget(null)}
        >
          <div
            id="reversal-modal-container"
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4 border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Reverse Payment Record</h3>
                <p className="text-xs text-slate-500">
                  Receipt: <span className="font-mono">{reversalTarget.receiptNumber}</span>
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              You are about to reverse the payment of{' '}
              <span className="font-bold text-slate-900">₹{reversalTarget.totalAmount}</span> for{' '}
              <span className="font-semibold text-slate-900">{reversalTarget.memberName}</span>.
              The associated monthly dues will be reverted back to <span className="font-bold text-amber-700">UNPAID</span>.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Reason for Reversal / Correction:
              </label>
              <textarea
                id="input-reversal-reason"
                rows={3}
                placeholder="e.g. Accidental confirmation, member cash refunded, duplicate entry..."
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                className="w-full p-2.5 text-xs border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                id="btn-cancel-reversal"
                onClick={() => setReversalTarget(null)}
                className="flex-1 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-reversal"
                onClick={handleConfirmReversal}
                disabled={isReversing || !reversalReason.trim()}
                className="flex-1 py-2.5 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isReversing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Reversal'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Direct Cash Payment */}
      {manualPayTarget && (
        <div
          id="manual-pay-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setManualPayTarget(null)}
        >
          <div
            id="manual-pay-modal-container"
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4 border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-emerald-600">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Direct Cash Payment</h3>
                <p className="text-xs text-slate-500">Record cash physically received in hand</p>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Member Name:</span>
                <span className="font-bold text-slate-900">{manualPayTarget.memberName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Member ID:</span>
                <span className="font-mono font-semibold text-slate-800">{manualPayTarget.memberId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fee Month:</span>
                <span className="font-semibold text-slate-800">{manualPayTarget.monthKey}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 text-sm font-bold">
                <span>Amount to Collect:</span>
                <span className="text-emerald-700">₹{manualPayTarget.baseFee}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                id="btn-cancel-manual-pay"
                onClick={() => setManualPayTarget(null)}
                className="flex-1 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-manual-pay"
                onClick={handleConfirmManualPayment}
                disabled={isManualPaying}
                className="flex-1 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isManualPaying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Cash Received'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
