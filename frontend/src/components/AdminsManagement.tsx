import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { User } from '../types';
import {
  Shield,
  UserPlus,
  Phone,
  Calendar,
  Power,
  IdCard,
  AlertCircle,
  Loader2,
  X,
  ShieldAlert,
} from 'lucide-react';
import { DigitalIdCard } from './DigitalIdCard';

export const AdminsManagement: React.FC = () => {
  const [admins, setAdmins] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newFullName, setNewFullName] = useState<string>('');
  const [newPhone, setNewPhone] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Digital ID modal state
  const [selectedAdminIdCard, setSelectedAdminIdCard] = useState<User | null>(null);

  const fetchAdmins = async () => {
    setIsLoading(true);
    try {
      const res = await api.getAdmins();
      setAdmins(res.admins);
    } catch (err: any) {
      console.error('Failed to load admins:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsAdding(true);
    try {
      await api.addAdmin({
        fullName: newFullName,
        phoneNumber: newPhone,
        password: newPassword,
      });
      setShowAddModal(false);
      setNewFullName('');
      setNewPhone('');
      setNewPassword('');
      fetchAdmins();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to add administrator.');
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleAdminStatus = async (admin: User) => {
    const newStatus = admin.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await api.toggleAdminStatus(admin.id, newStatus);
      fetchAdmins();
    } catch (err: any) {
      alert(err.message || 'Failed to update admin status.');
    }
  };

  return (
    <div id="admins-management-container" className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">
              Club Administrators
            </h2>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
              Equal Permissions
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage authorized system administrators, security safeguards, and official credentials
          </p>
        </div>

        <button
          id="btn-open-add-admin"
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New Admin</span>
        </button>
      </div>

      {/* Safeguard Notice */}
      <div className="p-4 bg-amber-50/80 border border-amber-200/80 rounded-2xl text-xs text-amber-900 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">System Safeguard Enforced</p>
          <p className="text-amber-800 leading-relaxed">
            All 5 initial administrators have equal verification authority. The system incorporates
            strict safeguards preventing the removal or deactivation of the last active administrator.
          </p>
        </div>
      </div>

      {/* Admins Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-full p-12 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-slate-600" />
            <span>Loading administrators...</span>
          </div>
        ) : (
          admins.map((admin) => (
            <div
              key={admin.id}
              className={`bg-white p-5 rounded-2xl border ${
                admin.status === 'ACTIVE'
                  ? 'border-slate-200 shadow-xs'
                  : 'border-slate-200/60 opacity-60 bg-slate-50'
              } flex flex-col justify-between space-y-4`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-800 border border-amber-500/20 flex items-center justify-center font-bold text-sm">
                    MBS
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 leading-tight">
                      {admin.fullName}
                    </h3>
                    <span className="font-mono text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded inline-block mt-1">
                      {admin.memberId}
                    </span>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    admin.status === 'ACTIVE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {admin.status}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-mono">{admin.phoneNumber}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Admin since {admin.joinDate}</span>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  id={`btn-admin-idcard-${admin.memberId}`}
                  onClick={() => setSelectedAdminIdCard(admin)}
                  className="flex-1 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <IdCard className="w-3.5 h-3.5" />
                  <span>ID Card</span>
                </button>
                <button
                  id={`btn-toggle-admin-${admin.memberId}`}
                  onClick={() => handleToggleAdminStatus(admin)}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl transition cursor-pointer ${
                    admin.status === 'ACTIVE'
                      ? 'bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal: Add Admin */}
      {showAddModal && (
        <div
          id="add-admin-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setShowAddModal(false)}
        >
          <div
            id="add-admin-modal-container"
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4 border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Add New Administrator</h3>
                  <p className="text-[11px] text-slate-500">
                    Full verification & management permissions
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddAdmin} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Full Name *</label>
                <input
                  id="input-new-admin-name"
                  type="text"
                  required
                  placeholder="e.g. Subir Mukherjee"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Phone Number (Login ID) *</label>
                <input
                  id="input-new-admin-phone"
                  type="tel"
                  required
                  placeholder="10-digit mobile number"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Password *</label>
                <input
                  id="input-new-admin-password"
                  type="password"
                  required
                  placeholder="At least 4 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>

              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-add-admin"
                  type="submit"
                  disabled={isAdding}
                  className="flex-1 py-2.5 text-xs font-bold bg-amber-700 hover:bg-amber-800 text-white rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isAdding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Create Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Admin Digital ID Card */}
      {selectedAdminIdCard && (
        <div
          id="admin-idcard-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
          onClick={() => setSelectedAdminIdCard(null)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <DigitalIdCard
              user={selectedAdminIdCard}
              onClose={() => setSelectedAdminIdCard(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
