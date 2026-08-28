import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { MemberDuesSummary, MonthlyDue, Payment, QRPaymentSession } from '../types';
import { QRCodeSVG } from 'qrcode.react';
import {
  CreditCard,
  QrCode,
  CheckCircle2,
  AlertCircle,
  Clock,
  IdCard,
  IndianRupee,
  Receipt,
  Sparkles,
  ShieldCheck,
  Calendar,
  Phone,
  Info,
  Loader2,
  X,
  ArrowRight,
} from 'lucide-react';
import { DigitalIdCard } from './DigitalIdCard';
import { ReceiptModal } from './ReceiptModal';

interface MemberDashboardProps {
  onNavigateToHistory: () => void;
  onNavigateToIdCard: () => void;
}

export const MemberDashboard: React.FC<MemberDashboardProps> = ({
  onNavigateToHistory,
  onNavigateToIdCard,
}) => {
  const { user } = useAuth();

  const [duesSummary, setDuesSummary] = useState<MemberDuesSummary | null>(null);
  const [allDues, setAllDues] = useState<MonthlyDue[]>([]);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Dynamic QR Payment Modal
  const [qrSession, setQrSession] = useState<QRPaymentSession | null>(null);
  const [isGeneratingQR, setIsGeneratingQR] = useState<boolean>(false);
  const [qrCountdown, setQrCountdown] = useState<number>(0);
  const [qrErrorMessage, setQrErrorMessage] = useState<string | null>(null);

  // Receipt Modal
  const [selectedReceipt, setSelectedReceipt] = useState<Payment | null>(null);

  // Load Member Data
  const loadMemberData = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const res = await api.getMemberDetails(user.id);
      setDuesSummary(res.duesSummary);
      setAllDues(res.allDues);
      setRecentPayments(res.paymentHistory);
    } catch (err: any) {
      console.error('Failed to load member details:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMemberData();
  }, [user]);

  // Handle Generating Dynamic QR Session
  const handleGeneratePaymentQR = async () => {
    setIsGeneratingQR(true);
    setQrErrorMessage(null);
    try {
      const res = await api.createQRPaymentSession();
      setQrSession(res.session);

      // Compute seconds remaining until expiration
      const diffMs = new Date(res.session.expiresAt).getTime() - Date.now();
      setQrCountdown(Math.max(0, Math.floor(diffMs / 1000)));
    } catch (err: any) {
      setQrErrorMessage(err.message || 'Failed to create payment QR.');
    } finally {
      setIsGeneratingQR(false);
    }
  };

  // QR Countdown Timer & Polling for Admin Confirmation
  useEffect(() => {
    let interval: any = null;
    let pollInterval: any = null;

    if (qrSession && qrSession.status === 'ACTIVE') {
      // Countdown
      interval = setInterval(() => {
        setQrCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      // Poll every 3 seconds to auto-detect when Admin scans & confirms
      pollInterval = setInterval(async () => {
        try {
          const res = await api.verifyQRPaymentSession(qrSession.token);
          if (res.session.status === 'USED') {
            clearInterval(pollInterval);
            clearInterval(interval);
            // Refresh member state
            setQrSession(null);
            loadMemberData();
          }
        } catch (e) {
          // If token expired or used
        }
      }, 3000);
    }

    return () => {
      if (interval) clearInterval(interval);
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [qrSession]);

  if (isLoading && !duesSummary) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">
            Loading your MOREPUKUR BYAM SAMITI account...
          </p>
        </div>
      </div>
    );
  }

  const isCurrentMonthPaid = duesSummary?.currentMonthStatus === 'PAID';
  const hasOutstandingDues = (duesSummary?.totalAmount || 0) > 0;

  // Format MM:SS for QR countdown
  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div id="member-dashboard-container" className="space-y-6 max-w-4xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Official Member
              </span>
              <span className="text-xs font-mono text-slate-300">{user?.memberId}</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight">{user?.fullName}</h2>
            <p className="text-xs text-slate-300 italic">
              "এটা আমাদের সবার ক্লাব এবং আমরা সবাই এর পরিবার"
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-member-view-idcard"
              onClick={onNavigateToIdCard}
              className="px-3.5 py-2 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 transition flex items-center gap-1.5 cursor-pointer backdrop-blur-xs"
            >
              <IdCard className="w-4 h-4" />
              <span>Digital ID</span>
            </button>
          </div>
        </div>

        {/* Current Month Status Strip */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span>Current Month Fee:</span>
            {isCurrentMonthPaid ? (
              <span className="font-bold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> PAID
              </span>
            ) : (
              <span className="font-bold text-amber-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> UNPAID
              </span>
            )}
          </div>

          <div className="text-slate-300 text-[11px]">
            Normal window: 1st–15th (₹10/day fine after 15th)
          </div>
        </div>
      </div>

      {/* Main Payment & Dues Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                Fee Obligations & Dues
              </span>
              <h3 className="text-lg font-black text-slate-900">Outstanding Membership Balance</h3>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-500 block">Total Payable Now</span>
              <span
                className={`text-3xl font-black ${
                  hasOutstandingDues ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                ₹{duesSummary?.totalAmount || 0}
              </span>
            </div>
          </div>

          {/* Dues Breakdown or All Paid Banner */}
          {!hasOutstandingDues ? (
            <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 className="font-bold text-base text-emerald-950">You're All Caught Up!</h4>
              <p className="text-xs text-emerald-700 max-w-sm mx-auto">
                All your monthly club fees are fully paid. Thank you for supporting MOREPUKUR BYAM SAMITI.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Itemized Breakdown List */}
              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <div className="bg-slate-50 px-4 py-2.5 font-bold text-slate-700 text-[11px] border-b border-slate-200 grid grid-cols-12">
                  <span className="col-span-6">Unpaid Month</span>
                  <span className="col-span-2 text-right">Base</span>
                  <span className="col-span-2 text-right">Fine</span>
                  <span className="col-span-2 text-right">Total</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {duesSummary?.breakdown.map((item, idx) => (
                    <div key={idx} className="px-4 py-3 grid grid-cols-12 items-center text-slate-800">
                      <div className="col-span-6">
                        <p className="font-bold text-slate-900">{item.monthName}</p>
                        {item.lateDays > 0 ? (
                          <p className="text-[11px] text-amber-700 font-medium">
                            {item.lateDays} days late past 15th (₹10/day)
                          </p>
                        ) : (
                          <p className="text-[11px] text-emerald-600 font-medium">
                            Within 1st–15th window (₹0 fine)
                          </p>
                        )}
                      </div>
                      <span className="col-span-2 text-right font-medium text-slate-600">
                        ₹{item.baseFee}
                      </span>
                      <span className="col-span-2 text-right font-semibold text-amber-700">
                        {item.fine > 0 ? `₹${item.fine}` : '₹0'}
                      </span>
                      <span className="col-span-2 text-right font-black text-slate-900 text-sm">
                        ₹{item.total}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-bold text-slate-900 block">Total Amount to Pay</span>
                    <span className="text-[11px] text-slate-500">
                      Base ₹{duesSummary?.totalBaseFee} + Late Fine ₹{duesSummary?.totalFine}
                    </span>
                  </div>
                  <span className="text-2xl font-black text-slate-900">
                    ₹{duesSummary?.totalAmount}
                  </span>
                </div>
              </div>

              {/* Pay By Cash Button */}
              <div className="pt-2">
                <button
                  id="btn-member-pay-by-cash"
                  onClick={handleGeneratePaymentQR}
                  disabled={isGeneratingQR}
                  className="w-full py-4 text-sm font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-2xl flex items-center justify-center gap-2.5 shadow-xl shadow-slate-900/10 transition cursor-pointer disabled:opacity-50"
                >
                  <QrCode className="w-5 h-5 text-emerald-400" />
                  <span>
                    {isGeneratingQR
                      ? 'Generating Secure Payment Session...'
                      : `Pay by Cash (Generate Dynamic QR Code • ₹${duesSummary?.totalAmount})`}
                  </span>
                </button>
                <p className="text-[11px] text-center text-slate-500 mt-2">
                  Generate a temporary single-use QR code to show to the club administrator at the counter.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Future Online Payment Placeholder */}
        <div className="bg-slate-50/80 p-4 border-t border-slate-200 flex items-start gap-3 text-xs text-slate-600">
          <div className="w-8 h-8 rounded-lg bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 font-bold">
            UPI
          </div>
          <div className="space-y-0.5">
            <p className="font-bold text-slate-800">Online UPI Payment (Upcoming Feature)</p>
            <p className="text-[11px] text-slate-500">
              Online payments via UPI / QR gateway will be activated in the next system phase. Currently, all monthly fees are accepted via offline cash verification.
            </p>
          </div>
        </div>
      </div>

      {/* Recent Receipts Quick View */}
      {recentPayments.length > 0 && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Your Recent Receipts</h3>
            <button
              onClick={onNavigateToHistory}
              className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View All History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentPayments.slice(0, 3).map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900">{p.monthKeys.join(', ')}</div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {p.receiptNumber} • {new Date(p.paymentDate).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-black text-slate-900 text-sm">₹{p.totalAmount}</span>
                  <button
                    onClick={() => setSelectedReceipt(p)}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Dynamic Cash Payment QR Code */}
      {qrSession && (
        <div
          id="dynamic-qr-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto"
          onClick={() => setQrSession(null)}
        >
          <div
            id="dynamic-qr-modal-container"
            className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-6 space-y-5 border border-slate-200 text-center my-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setQrSession(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="space-y-1 pt-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Single-Use Dynamic Payment QR
              </span>
              <h3 className="text-lg font-black text-slate-900">Cash Payment Verification</h3>
              <p className="text-xs text-slate-500">
                Show this QR to an Admin at the MOREPUKUR BYAM SAMITI desk
              </p>
            </div>

            {/* The Dynamic QR Image */}
            <div className="p-4 bg-white rounded-2xl shadow-md border-2 border-slate-900 inline-block">
              <QRCodeSVG
                value={qrSession.token}
                size={180}
                level="H"
                includeMargin={true}
              />
            </div>

            {/* Amount & Countdown */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Cash to Hand Over:</span>
                <span className="text-lg font-black text-slate-900">
                  ₹{qrSession.totalAmount}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200">
                <span className="text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  QR Valid For:
                </span>
                <span className="font-mono font-bold text-amber-700">
                  {formatCountdown(qrCountdown)}
                </span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-950 text-[11px] leading-relaxed border border-emerald-200/60 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
              <span>
                Waiting for Admin verification. This screen will auto-refresh immediately once confirmed.
              </span>
            </div>

            <button
              onClick={() => setQrSession(null)}
              className="w-full py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition cursor-pointer"
            >
              Cancel / Close
            </button>
          </div>
        </div>
      )}

      {/* Modal: View Receipt */}
      {selectedReceipt && (
        <ReceiptModal payment={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      )}
    </div>
  );
};
