import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { FeeSetting, AuditLog } from '../types';
import {
  Settings,
  IndianRupee,
  History,
  ShieldCheck,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const [currentBaseFee, setCurrentBaseFee] = useState<number>(200);
  const [feeSettings, setFeeSettings] = useState<FeeSetting[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Update Fee Form
  const [newFee, setNewFee] = useState<string>('200');
  const [effectiveMonth, setEffectiveMonth] = useState<string>('2026-09');
  const [isUpdatingFee, setIsUpdatingFee] = useState<boolean>(false);
  const [feeSuccessMsg, setFeeSuccessMsg] = useState<string | null>(null);
  const [feeErrorMsg, setFeeErrorMsg] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [feeRes, logsRes] = await Promise.all([
        api.getFeeSettings(),
        api.getAuditLogs(100),
      ]);
      setCurrentBaseFee(feeRes.currentBaseFee);
      setFeeSettings(feeRes.feeSettings);
      setAuditLogs(logsRes.logs);
      setNewFee(String(feeRes.currentBaseFee));
    } catch (err: any) {
      console.error('Failed to load settings data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateFee = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeeSuccessMsg(null);
    setFeeErrorMsg(null);
    setIsUpdatingFee(true);

    const parsed = parseFloat(newFee);
    if (isNaN(parsed) || parsed <= 0) {
      setFeeErrorMsg('Please enter a valid positive monthly fee.');
      setIsUpdatingFee(false);
      return;
    }

    try {
      const res = await api.updateFeeSetting(parsed, effectiveMonth);
      setFeeSuccessMsg(res.message);
      fetchData();
    } catch (err: any) {
      setFeeErrorMsg(err.message || 'Failed to update fee setting.');
    } finally {
      setIsUpdatingFee(false);
    }
  };

  return (
    <div id="settings-view-container" className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">
          Club Configuration & Audit Logs
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure membership fee schedules, late fine policies, and inspect official administrative action logs
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 1 Column: Membership Fee Configuration */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                ₹
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Monthly Membership Fee</h3>
                <p className="text-[11px] text-slate-500">Official club base fee</p>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Current Active Fee
              </span>
              <div className="text-3xl font-black text-slate-900">₹{currentBaseFee}</div>
              <p className="text-[11px] text-slate-500">Per member / month</p>
            </div>

            {/* Change Fee Form */}
            <form onSubmit={handleUpdateFee} className="space-y-3 text-xs pt-1">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">New Base Fee (₹) *</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                  <input
                    id="input-new-base-fee"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={newFee}
                    onChange={(e) => setNewFee(e.target.value)}
                    className="w-full pl-7 pr-3 py-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">
                  Effective From Month (YYYY-MM) *
                </label>
                <input
                  id="input-fee-effective-month"
                  type="month"
                  required
                  value={effectiveMonth}
                  onChange={(e) => setEffectiveMonth(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>

              {/* Historical Protection Notice */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
                <p className="font-bold text-slate-800 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Historical Integrity Protected
                </p>
                <p>
                  Fee changes apply only to future dues from the effective month. Historical payment
                  snapshots and previous month records remain unaltered.
                </p>
              </div>

              {feeSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{feeSuccessMsg}</span>
                </div>
              )}

              {feeErrorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{feeErrorMsg}</span>
                </div>
              )}

              <button
                id="btn-save-fee-setting"
                type="submit"
                disabled={isUpdatingFee}
                className="w-full py-2.5 font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isUpdatingFee ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Update Base Fee'}
              </button>
            </form>
          </div>

          {/* Fee Changes History */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-slate-400" />
              <span>Fee Adjustment History</span>
            </h4>
            <div className="divide-y divide-slate-100 text-xs">
              {feeSettings.map((fs) => (
                <div key={fs.id} className="py-2 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900">₹{fs.baseFee} / month</span>
                    <span className="block text-[10px] text-slate-500">
                      Effective: {fs.effectiveFrom} • By {fs.changedByAdminName}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {new Date(fs.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 2 Columns: Audit Trail Logs */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Administrative Audit Trail</h3>
              <p className="text-[11px] text-slate-500">
                Tamper-evident logs of fee confirmations, reversals, admin changes, and member actions
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-slate-100 rounded-full text-slate-700">
              {auditLogs.length} events
            </span>
          </div>

          {isLoading ? (
            <div className="p-12 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-slate-600" />
              <span>Loading audit logs...</span>
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-xs">
              No audit logs recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="py-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-800 uppercase">
                        {log.action}
                      </span>
                      <span className="text-slate-600 font-medium">
                        by <span className="font-bold text-slate-900">{log.actorName}</span> (
                        {log.actorRole})
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed pl-1">{log.details}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
