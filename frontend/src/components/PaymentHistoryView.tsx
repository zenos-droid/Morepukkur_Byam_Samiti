import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { Payment } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  CreditCard,
  Search,
  Receipt,
  RotateCcw,
  Calendar,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  IndianRupee,
} from 'lucide-react';
import { ReceiptModal } from './ReceiptModal';

export const PaymentHistoryView: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [payments, setPayments] = useState<Payment[]>([]);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('2026');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals
  const [selectedReceipt, setSelectedReceipt] = useState<Payment | null>(null);
  const [reversalTarget, setReversalTarget] = useState<Payment | null>(null);
  const [reversalReason, setReversalReason] = useState<string>('');
  const [isReversing, setIsReversing] = useState<boolean>(false);

  const fetchPayments = async () => {
    setIsLoading(true);
    try {
      const res = await api.getPayments({
        search,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        year: yearFilter === 'ALL' ? undefined : yearFilter,
      });
      setPayments(res.payments);
    } catch (err: any) {
      console.error('Failed to fetch payments:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [search, statusFilter, yearFilter]);

  const handleConfirmReversal = async () => {
    if (!reversalTarget || !reversalReason.trim()) return;
    setIsReversing(true);
    try {
      await api.reversePayment(reversalTarget.id, reversalReason.trim());
      setReversalTarget(null);
      setReversalReason('');
      fetchPayments();
    } catch (err: any) {
      alert(err.message || 'Failed to reverse payment.');
    } finally {
      setIsReversing(false);
    }
  };

  return (
    <div id="payment-history-container" className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">
            Payment & Fee Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete verifiable payment records, digital receipts, and audit trail
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            id="input-search-payments"
            type="text"
            placeholder={
              isAdmin
                ? 'Search by receipt #, member name, member ID, phone...'
                : 'Search your payment receipts...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-slate-50/50"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
            <span className="text-slate-500 font-medium text-[11px]">Year:</span>
            <select
              id="select-pay-year"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Years</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </select>
          </div>

          <div className="flex items-center gap-1 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
            <span className="text-slate-500 font-medium text-[11px]">Status:</span>
            <select
              id="select-pay-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="REVERSED">Reversed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-slate-600" />
            <span>Loading payment records...</span>
          </div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs space-y-1">
            <CreditCard className="w-8 h-8 mx-auto text-slate-400" />
            <p className="font-bold text-slate-700">No payment records found</p>
            <p className="text-[11px] text-slate-400">
              There are no matching payments for this search criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Paid For Month(s)</th>
                  <th className="py-3 px-4">Breakdown (Base + Fine)</th>
                  <th className="py-3 px-4">Total Paid</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => {
                  const isReversed = p.status === 'REVERSED';
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-slate-50/80 transition ${
                        isReversed ? 'opacity-50 bg-rose-50/20' : ''
                      }`}
                    >
                      {/* Receipt Number */}
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-slate-900">{p.receiptNumber}</span>
                        <span className="block text-[10px] text-slate-400 uppercase">
                          {p.paymentMethod}
                        </span>
                      </td>

                      {/* Member */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{p.memberName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {p.memberId}
                        </div>
                      </td>

                      {/* Months Paid */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">
                          {p.monthKeys.join(', ')}
                        </div>
                        <span className="text-[10px] text-slate-400">
                          Verified by {p.confirmedByAdminName}
                        </span>
                      </td>

                      {/* Breakdown */}
                      <td className="py-3 px-4">
                        <span className="text-slate-700">
                          Base: ₹{p.totalBaseFee}
                        </span>
                        {p.totalFine > 0 && (
                          <span className="text-amber-700 block text-[11px] font-semibold">
                            + Late Fine: ₹{p.totalFine}
                          </span>
                        )}
                      </td>

                      {/* Total */}
                      <td className="py-3 px-4">
                        <span className="font-black text-slate-900 text-sm">₹{p.totalAmount}</span>
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 text-slate-600">
                        {new Date(p.paymentDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {isReversed ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 uppercase">
                            REVERSED
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 uppercase">
                            COMPLETED
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            id={`btn-ledger-receipt-${p.id}`}
                            onClick={() => setSelectedReceipt(p)}
                            title="View Receipt"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                          </button>

                          {isAdmin && !isReversed && (
                            <button
                              id={`btn-ledger-reverse-${p.id}`}
                              onClick={() => setReversalTarget(p)}
                              title="Reverse Mistake"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 transition cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: View Receipt */}
      {selectedReceipt && (
        <ReceiptModal payment={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      )}

      {/* Modal: Reverse Payment */}
      {reversalTarget && (
        <div
          id="history-reversal-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setReversalTarget(null)}
        >
          <div
            id="history-reversal-modal-container"
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4 border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Reverse Payment</h3>
                <p className="text-xs text-slate-500 font-mono">
                  {reversalTarget.receiptNumber}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              Reversing this payment of <span className="font-bold">₹{reversalTarget.totalAmount}</span> will restore the member's dues for{' '}
              <span className="font-semibold">{reversalTarget.monthKeys.join(', ')}</span> back to{' '}
              <span className="font-bold text-amber-700">UNPAID</span>.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Reason for Reversal / Correction:
              </label>
              <textarea
                id="input-ledger-reversal-reason"
                rows={3}
                required
                placeholder="Please state why this payment is being reversed..."
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                className="w-full p-2.5 text-xs border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setReversalTarget(null)}
                className="flex-1 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-ledger-reversal"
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
    </div>
  );
};
