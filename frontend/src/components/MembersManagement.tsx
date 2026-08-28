import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { EnrichedMember, User, MemberDuesSummary, MonthlyDue, Payment } from '../types';
import {
  Users,
  Search,
  UserPlus,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  IdCard,
  Eye,
  Edit2,
  Power,
  RotateCcw,
  Receipt,
  IndianRupee,
  Loader2,
  X,
  Phone,
  Calendar,
  Lock,
} from 'lucide-react';
import { DigitalIdCard } from './DigitalIdCard';
import { ReceiptModal } from './ReceiptModal';

interface MembersManagementProps {
  initialPaymentFilter?: string;
}

export const MembersManagement: React.FC<MembersManagementProps> = ({
  initialPaymentFilter = 'ALL',
}) => {
  const [members, setMembers] = useState<EnrichedMember[]>([]);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<string>(initialPaymentFilter);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Add Member Modal State
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newFullName, setNewFullName] = useState<string>('');
  const [newPhone, setNewPhone] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [newJoinDate, setNewJoinDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Member Detail Drawer State
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [memberDetail, setMemberDetail] = useState<{
    member: User;
    duesSummary: MemberDuesSummary;
    allDues: MonthlyDue[];
    paymentHistory: Payment[];
  } | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);

  // Edit Member Modal State
  const [editingMember, setEditingMember] = useState<User | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editPhone, setEditPhone] = useState<string>('');
  const [editJoinDate, setEditJoinDate] = useState<string>('');
  const [editPassword, setEditPassword] = useState<string>('');
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);

  // ID Card Modal State
  const [idCardUser, setIdCardUser] = useState<User | null>(null);

  // Receipt Modal State
  const [selectedReceipt, setSelectedReceipt] = useState<Payment | null>(null);

  const fetchMembers = async () => {
    setIsLoading(true);
    try {
      const res = await api.getMembers({
        search,
        status: statusFilter,
        payment: paymentFilter,
      });
      setMembers(res.members);
    } catch (err: any) {
      console.error('Failed to fetch members:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [search, statusFilter, paymentFilter]);

  // Load Single Member Details
  const handleOpenMemberDetail = async (memberId: string) => {
    setSelectedMemberId(memberId);
    setIsLoadingDetail(true);
    try {
      const res = await api.getMemberDetails(memberId);
      setMemberDetail(res);
    } catch (err: any) {
      alert(err.message || 'Failed to load member details.');
      setSelectedMemberId(null);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  // Add Member
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    setIsAdding(true);
    try {
      await api.addMember({
        fullName: newFullName,
        phoneNumber: newPhone,
        password: newPassword,
        joinDate: newJoinDate,
      });
      setShowAddModal(false);
      setNewFullName('');
      setNewPhone('');
      setNewPassword('');
      fetchMembers();
    } catch (err: any) {
      setAddError(err.message || 'Failed to create member.');
    } finally {
      setIsAdding(false);
    }
  };

  // Toggle Active/Inactive
  const handleToggleStatus = async (memberId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await api.toggleMemberStatus(memberId, newStatus);
      fetchMembers();
      if (memberDetail && memberDetail.member.id === memberId) {
        setMemberDetail({
          ...memberDetail,
          member: { ...memberDetail.member, status: newStatus },
        });
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update member status.');
    }
  };

  // Edit Member
  const handleStartEdit = (user: User) => {
    setEditingMember(user);
    setEditName(user.fullName);
    setEditPhone(user.phoneNumber);
    setEditJoinDate(user.joinDate);
    setEditPassword('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setIsSavingEdit(true);
    try {
      const payload: any = {
        fullName: editName,
        phoneNumber: editPhone,
        joinDate: editJoinDate,
      };
      if (editPassword.trim()) {
        payload.password = editPassword.trim();
      }
      await api.updateMember(editingMember.id, payload);
      setEditingMember(null);
      fetchMembers();
      if (selectedMemberId === editingMember.id) {
        handleOpenMemberDetail(editingMember.id);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to save changes.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div id="members-management-container" className="space-y-6">
      {/* Header & Add Button */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">
            Club Members Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage memberships, track individual dues, generate digital ID cards, and record fees
          </p>
        </div>

        <button
          id="btn-open-add-member"
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New Member</span>
        </button>
      </div>

      {/* Search & Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            id="input-search-members"
            type="text"
            placeholder="Search by name, phone number, or Member ID (e.g. MBS-M-1001)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-slate-50/50"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
            <span className="text-slate-500 font-medium text-[11px]">Fee Status:</span>
            <select
              id="select-fee-filter"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Fees</option>
              <option value="PAID">Paid This Month</option>
              <option value="UNPAID">Unpaid This Month</option>
            </select>
          </div>

          <div className="flex items-center gap-1 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
            <span className="text-slate-500 font-medium text-[11px]">Account:</span>
            <select
              id="select-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Accounts</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-slate-600" />
            <span>Loading members...</span>
          </div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs space-y-1">
            <Users className="w-8 h-8 mx-auto text-slate-400" />
            <p className="font-bold text-slate-700">No members found</p>
            <p className="text-[11px] text-slate-400">
              Try adjusting your search query or filter options.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Member Info</th>
                  <th className="py-3 px-4">Member ID</th>
                  <th className="py-3 px-4">Join Date</th>
                  <th className="py-3 px-4">Current Month</th>
                  <th className="py-3 px-4">Outstanding Dues</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => {
                  const isPaid = m.monthPaymentStatus === 'PAID';
                  const isInactive = m.status === 'INACTIVE';

                  return (
                    <tr
                      key={m.id}
                      className={`hover:bg-slate-50/80 transition ${
                        isInactive ? 'opacity-50 bg-slate-50/40' : ''
                      }`}
                    >
                      {/* Name & Phone */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{m.fullName}</div>
                        <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{m.phoneNumber}</span>
                        </div>
                      </td>

                      {/* Member ID */}
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold px-2 py-0.5 bg-slate-100 text-slate-800 rounded border border-slate-200">
                          {m.memberId}
                        </span>
                      </td>

                      {/* Join Date */}
                      <td className="py-3 px-4 text-slate-600">{m.joinDate}</td>

                      {/* Current Month Payment */}
                      <td className="py-3 px-4">
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Paid
                          </span>
                        ) : isInactive ? (
                          <span className="text-[11px] text-slate-400 font-medium">—</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            <AlertCircle className="w-3 h-3" /> Unpaid
                          </span>
                        )}
                      </td>

                      {/* Outstanding Dues */}
                      <td className="py-3 px-4">
                        {m.totalPendingAmount > 0 ? (
                          <div>
                            <span className="font-bold text-slate-900">
                              ₹{m.totalPendingAmount}
                            </span>
                            <span className="block text-[10px] text-amber-700">
                              {m.unpaidMonthsCount} month{m.unpaidMonthsCount > 1 ? 's' : ''} due
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-600">
                            All Clear
                          </span>
                        )}
                      </td>

                      {/* Account Status */}
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            m.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            id={`btn-view-member-${m.memberId}`}
                            onClick={() => handleOpenMemberDetail(m.id)}
                            title="View Dues & History"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            id={`btn-id-card-${m.memberId}`}
                            onClick={() =>
                              setIdCardUser({
                                id: m.id,
                                phoneNumber: m.phoneNumber,
                                fullName: m.fullName,
                                role: 'MEMBER',
                                status: m.status,
                                memberId: m.memberId,
                                joinDate: m.joinDate,
                              })
                            }
                            title="Digital ID Card"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                          >
                            <IdCard className="w-3.5 h-3.5" />
                          </button>
                          <button
                            id={`btn-edit-member-${m.memberId}`}
                            onClick={() =>
                              handleStartEdit({
                                id: m.id,
                                phoneNumber: m.phoneNumber,
                                fullName: m.fullName,
                                role: 'MEMBER',
                                status: m.status,
                                memberId: m.memberId,
                                joinDate: m.joinDate,
                              })
                            }
                            title="Edit Member"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            id={`btn-toggle-member-${m.memberId}`}
                            onClick={() => handleToggleStatus(m.id, m.status)}
                            title={m.status === 'ACTIVE' ? 'Deactivate Member' : 'Activate Member'}
                            className={`p-1.5 rounded-lg transition cursor-pointer ${
                              m.status === 'ACTIVE'
                                ? 'bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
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

      {/* Modal: Add New Member */}
      {showAddModal && (
        <div
          id="add-member-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setShowAddModal(false)}
        >
          <div
            id="add-member-modal-container"
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4 border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Add New Club Member</h3>
                  <p className="text-[11px] text-slate-500">
                    Creates account, generates unique Member ID and join records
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

            <form onSubmit={handleAddMember} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Full Name *</label>
                <input
                  id="input-new-member-name"
                  type="text"
                  required
                  placeholder="e.g. Rahul Karmakar"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Phone Number (Login ID) *</label>
                <input
                  id="input-new-member-phone"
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
                  id="input-new-member-password"
                  type="password"
                  required
                  placeholder="At least 4 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Join Date</label>
                <input
                  id="input-new-member-joindate"
                  type="date"
                  value={newJoinDate}
                  onChange={(e) => setNewJoinDate(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>

              {addError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{addError}</span>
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
                  id="btn-submit-add-member"
                  type="submit"
                  disabled={isAdding}
                  className="flex-1 py-2.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isAdding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Create Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Member */}
      {editingMember && (
        <div
          id="edit-member-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setEditingMember(null)}
        >
          <div
            id="edit-member-modal-container"
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4 border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Edit Member Details</h3>
                  <p className="text-[11px] text-slate-500 font-mono">{editingMember.memberId}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingMember(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Full Name</label>
                <input
                  id="input-edit-member-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Phone Number</label>
                <input
                  id="input-edit-member-phone"
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Join Date</label>
                <input
                  id="input-edit-member-joindate"
                  type="date"
                  value={editJoinDate}
                  onChange={(e) => setEditJoinDate(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">
                  Reset Password (Leave blank to keep current)
                </label>
                <input
                  id="input-edit-member-password"
                  type="password"
                  placeholder="Enter new password to reset"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="flex-1 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-save-member-edit"
                  type="submit"
                  disabled={isSavingEdit}
                  className="flex-1 py-2.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isSavingEdit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Drawer / Modal: Single Member Details & Full Dues Ledger */}
      {selectedMemberId && memberDetail && (
        <div
          id="member-detail-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
          onClick={() => {
            setSelectedMemberId(null);
            setMemberDetail(null);
          }}
        >
          <div
            id="member-detail-modal-container"
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl p-6 space-y-5 border border-slate-200 my-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-bold text-lg">
                  {memberDetail.member.fullName[0]}
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    {memberDetail.member.fullName}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 bg-slate-100 rounded text-slate-800">
                      {memberDetail.member.memberId}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      {memberDetail.member.phoneNumber}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        memberDetail.member.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {memberDetail.member.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="btn-modal-member-idcard"
                  onClick={() => setIdCardUser(memberDetail.member)}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                >
                  <IdCard className="w-3.5 h-3.5" />
                  <span>ID Card</span>
                </button>
                <button
                  onClick={() => {
                    setSelectedMemberId(null);
                    setMemberDetail(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Outstanding Summary Alert */}
            <div
              className={`p-4 rounded-xl border text-xs flex items-center justify-between ${
                memberDetail.duesSummary.totalAmount > 0
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <div>
                <span className="font-bold block text-sm">
                  {memberDetail.duesSummary.totalAmount > 0
                    ? `Total Outstanding: ₹${memberDetail.duesSummary.totalAmount}`
                    : 'All Fees Up to Date!'}
                </span>
                <span className="text-[11px] opacity-80">
                  {memberDetail.duesSummary.unpaidDues.length > 0
                    ? `${memberDetail.duesSummary.unpaidDues.length} unpaid month(s): ${memberDetail.duesSummary.breakdown
                        .map((b) => b.monthName)
                        .join(', ')}`
                    : 'No pending dues for this member.'}
                </span>
              </div>

              {memberDetail.duesSummary.totalAmount > 0 && (
                <button
                  id="btn-collect-all-dues"
                  onClick={async () => {
                    try {
                      const res = await api.manualCashPayment(
                        memberDetail.member.id,
                        memberDetail.duesSummary.unpaidDues.map((d) => d.monthKey)
                      );
                      setSelectedReceipt(res.payment);
                      handleOpenMemberDetail(memberDetail.member.id);
                      fetchMembers();
                    } catch (e: any) {
                      alert(e.message || 'Payment failed');
                    }
                  }}
                  className="px-3.5 py-2 font-bold bg-slate-900 text-white rounded-xl shadow-xs hover:bg-slate-800 transition cursor-pointer whitespace-nowrap"
                >
                  Collect Cash (₹{memberDetail.duesSummary.totalAmount})
                </button>
              )}
            </div>

            {/* Complete Month-by-Month Dues History Ledger */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                Month-by-Month Membership Ledger
              </h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs max-h-56 overflow-y-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-500 font-bold text-[10px] uppercase border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">Month</th>
                      <th className="p-2.5">Base Fee</th>
                      <th className="p-2.5">Status</th>
                      <th className="p-2.5">Paid At</th>
                      <th className="p-2.5 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {memberDetail.allDues.map((due) => (
                      <tr key={due.id} className="hover:bg-slate-50/60">
                        <td className="p-2.5 font-semibold text-slate-900">{due.monthKey}</td>
                        <td className="p-2.5 text-slate-600">₹{due.baseFeeSnapshot}</td>
                        <td className="p-2.5">
                          {due.status === 'PAID' ? (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              PAID
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                              UNPAID
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 text-slate-500">
                          {due.paidAt ? new Date(due.paidAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="p-2.5 text-right">
                          {due.paymentId && (
                            <button
                              id={`btn-view-due-receipt-${due.id}`}
                              onClick={async () => {
                                try {
                                  const r = await api.getPaymentReceipt(due.paymentId!);
                                  setSelectedReceipt(r.payment);
                                } catch (e) {}
                              }}
                              className="text-[11px] text-emerald-700 hover:underline font-semibold cursor-pointer"
                            >
                              Receipt
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Digital ID Card */}
      {idCardUser && (
        <div
          id="idcard-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
          onClick={() => setIdCardUser(null)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <DigitalIdCard user={idCardUser} onClose={() => setIdCardUser(null)} />
          </div>
        </div>
      )}

      {/* Modal: Receipt View */}
      {selectedReceipt && (
        <ReceiptModal payment={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      )}
    </div>
  );
};
