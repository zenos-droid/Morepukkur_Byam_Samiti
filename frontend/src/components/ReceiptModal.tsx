import React from 'react';
import { Payment } from '../types';
import { CheckCircle2, AlertTriangle, Printer, X, ShieldCheck, ArrowDownCircle } from 'lucide-react';

interface ReceiptModalProps {
  payment: Payment;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ payment, onClose }) => {
  const isReversed = payment.status === 'REVERSED';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      id="receipt-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="receipt-modal-container"
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Reversal Banner if Applicable */}
        {isReversed && (
          <div className="bg-rose-50 border-b border-rose-200 p-3.5 flex items-start gap-2.5 text-rose-800 text-xs">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">PAYMENT REVERSED / CORRECTED</p>
              <p className="text-rose-700 mt-0.5">
                Reversed on {new Date(payment.reversedAt || '').toLocaleString()} by{' '}
                <span className="font-semibold">{payment.reversedByAdminName}</span>.
              </p>
              {payment.reversalReason && (
                <p className="mt-1 text-[11px] bg-rose-100/80 p-1.5 rounded text-rose-900">
                  <span className="font-semibold">Reason:</span> {payment.reversalReason}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Modal Close Button */}
        <button
          id="btn-close-receipt-top"
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Printable Receipt Content */}
        <div id="printable-receipt" className="p-6 space-y-5">
          {/* Header */}
          <div className="text-center space-y-1 pb-4 border-b border-slate-200">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 font-black text-sm mb-1">
              MBS
            </div>
            <h2 className="text-lg font-black tracking-wide text-slate-900 uppercase">
              MOREPUKUR BYAM SAMITI
            </h2>
            <p className="text-xs text-slate-600 font-medium italic">
              "এটা আমাদের সবার ক্লাব এবং আমরা সবাই এর পরিবার"
            </p>
            <p className="text-[11px] text-slate-400">
              Hooghly, West Bengal • Official Monthly Fee Receipt
            </p>
          </div>

          {/* Receipt Meta */}
          <div className="flex items-center justify-between text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
            <div>
              <span className="text-slate-400 block text-[10px]">Receipt Number</span>
              <span className="font-mono font-bold text-slate-800">{payment.receiptNumber}</span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[10px]">Date & Time</span>
              <span className="font-medium text-slate-800">
                {new Date(payment.paymentDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>

          {/* Member Info */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">Member Name</span>
              <span className="font-bold text-slate-900 text-sm">{payment.memberName}</span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[10px]">Member ID & Phone</span>
              <span className="font-mono font-semibold text-slate-800">{payment.memberId}</span>
              <span className="block text-[11px] text-slate-500">{payment.memberPhone}</span>
            </div>
          </div>

          {/* Breakdown Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
            <div className="bg-slate-100 px-3 py-2 grid grid-cols-12 font-bold text-slate-700 text-[11px]">
              <span className="col-span-6">Fee Description</span>
              <span className="col-span-2 text-right">Base</span>
              <span className="col-span-2 text-right">Fine</span>
              <span className="col-span-2 text-right">Total</span>
            </div>
            <div className="divide-y divide-slate-100">
              {payment.breakdown.map((item, idx) => (
                <div key={idx} className="px-3 py-2.5 grid grid-cols-12 items-center text-slate-800">
                  <div className="col-span-6">
                    <p className="font-semibold">{item.monthName || item.monthKey}</p>
                    {item.lateDays > 0 ? (
                      <p className="text-[10px] text-amber-700">
                        {item.lateDays} days late (₹10/day)
                      </p>
                    ) : (
                      <p className="text-[10px] text-emerald-600">On time (No fine)</p>
                    )}
                  </div>
                  <span className="col-span-2 text-right font-medium text-slate-600">
                    ₹{item.baseFee}
                  </span>
                  <span className="col-span-2 text-right font-medium text-amber-700">
                    {item.fine > 0 ? `₹${item.fine}` : '₹0'}
                  </span>
                  <span className="col-span-2 text-right font-bold text-slate-900">
                    ₹{item.total}
                  </span>
                </div>
              ))}
            </div>

            {/* Total Footer */}
            <div className="bg-slate-50 px-3 py-2.5 border-t border-slate-200 flex items-center justify-between text-sm">
              <span className="font-bold text-slate-800">Total Amount Received</span>
              <span className="font-black text-emerald-700 text-base">
                ₹{payment.totalAmount}
              </span>
            </div>
          </div>

          {/* Verification Details */}
          <div className="space-y-2 text-xs bg-emerald-50/60 p-3 rounded-xl border border-emerald-100 text-emerald-950">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 font-medium">Payment Mode</span>
              <span className="font-bold uppercase bg-emerald-200/80 px-2 py-0.5 rounded text-[11px] text-emerald-900">
                {payment.paymentMethod}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 font-medium">Verified & Confirmed By</span>
              <span className="font-semibold text-slate-900">{payment.confirmedByAdminName}</span>
            </div>
            <div className="flex items-center gap-1.5 pt-1 text-[11px] text-emerald-700 font-medium border-t border-emerald-200/60">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Authentic club fee receipt verified by MOREPUKUR BYAM SAMITI</span>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            id="btn-print-receipt"
            onClick={handlePrint}
            className="px-4 py-2 text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save
          </button>
          <button
            id="btn-close-receipt-bottom"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition cursor-pointer"
          >
            Close Receipt
          </button>
        </div>
      </div>
    </div>
  );
};
