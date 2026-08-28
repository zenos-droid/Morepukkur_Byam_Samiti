import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, UserCheck, Calendar, Phone, Award } from 'lucide-react';
import { User } from '../types';

interface DigitalIdCardProps {
  user: User;
  onClose?: () => void;
}

export const DigitalIdCard: React.FC<DigitalIdCardProps> = ({ user, onClose }) => {
  // Identity QR code (Permanent identity payload, distinct from temporary cash QR)
  const identityPayload = JSON.stringify({
    org: 'MOREPUKUR BYAM SAMITI',
    type: 'DIGITAL_ID',
    memberId: user.memberId,
    name: user.fullName,
    phone: user.phoneNumber,
    role: user.role,
    joinDate: user.joinDate,
    status: user.status,
  });

  const isAdmin = user.role === 'ADMIN';

  return (
    <div id={`digital-id-card-${user.id}`} className="relative max-w-sm w-full mx-auto">
      {/* Main ID Card */}
      <div
        className={`rounded-2xl border ${
          isAdmin
            ? 'bg-slate-900 text-slate-100 border-amber-500/40 shadow-xl shadow-amber-950/20'
            : 'bg-white text-slate-800 border-slate-200 shadow-xl shadow-slate-200/50'
        } overflow-hidden transition-all`}
      >
        {/* Header Header Band */}
        <div
          className={`p-4 ${
            isAdmin
              ? 'bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white'
              : 'bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-800 text-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center font-black text-sm tracking-wider border border-white/30">
                MBS
              </div>
              <div>
                <h3 className="font-bold text-sm tracking-wide leading-tight uppercase">
                  MOREPUKUR BYAM SAMITI
                </h3>
                <p className="text-[11px] text-white/90 font-medium leading-none mt-0.5">
                  ESTD. 2024 • Hooghly, West Bengal
                </p>
              </div>
            </div>
            <span
              className={`text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full uppercase border ${
                isAdmin
                  ? 'bg-amber-950/60 text-amber-200 border-amber-400/40'
                  : 'bg-emerald-950/50 text-emerald-200 border-emerald-400/30'
              }`}
            >
              {user.role}
            </span>
          </div>

          <p className="text-[11px] text-white/90 text-center font-normal mt-2.5 pt-2 border-t border-white/20 italic">
            "এটা আমাদের সবার ক্লাব এবং আমরা সবাই এর পরিবার"
          </p>
        </div>

        {/* Card Body */}
        <div className="p-5 space-y-4">
          {/* User Details & Photo Avatar */}
          <div className="flex items-center space-x-4">
            <div
              className={`w-16 h-16 rounded-xl flex items-center justify-center font-bold text-xl border ${
                isAdmin
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {user.fullName
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')}
            </div>

            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                {isAdmin ? 'Official Administrator' : 'Club Member'}
              </span>
              <h2 className="text-lg font-bold truncate leading-snug">
                {user.fullName}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                    isAdmin
                      ? 'bg-amber-950 text-amber-300 border border-amber-800/60'
                      : 'bg-slate-100 text-slate-800 border border-slate-200'
                  }`}
                >
                  {user.memberId}
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    user.status === 'ACTIVE'
                      ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                      : 'bg-rose-500/20 text-rose-600'
                  }`}
                >
                  {user.status}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Info Grid */}
          <div
            className={`grid grid-cols-2 gap-2 text-xs p-3 rounded-xl ${
              isAdmin ? 'bg-slate-800/80 border border-slate-700/60' : 'bg-slate-50 border border-slate-100'
            }`}
          >
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                <Phone className="w-3 h-3" /> Phone Number
              </span>
              <p className="font-semibold">{user.phoneNumber}</p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Member Since
              </span>
              <p className="font-semibold">{user.joinDate}</p>
            </div>
          </div>

          {/* Digital Verification QR Code */}
          <div className="flex items-center justify-between pt-1 border-t border-slate-200/20">
            <div className="space-y-1 max-w-[190px]">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified Digital ID</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-tight">
                Scan for identity verification at MOREPUKUR BYAM SAMITI premises.
              </p>
            </div>

            <div className="p-2 bg-white rounded-xl shadow-xs border border-slate-200">
              <QRCodeSVG
                value={identityPayload}
                size={70}
                level="M"
                includeMargin={false}
              />
            </div>
          </div>
        </div>

        {/* Security Footer */}
        <div
          className={`px-4 py-2 text-[10px] text-center font-medium border-t ${
            isAdmin
              ? 'bg-slate-950 text-slate-400 border-slate-800'
              : 'bg-slate-100 text-slate-500 border-slate-200'
          }`}
        >
          Authorized Official Digital Identity Card • Non-Transferable
        </div>
      </div>

      {onClose && (
        <button
          id="btn-close-id-card"
          onClick={onClose}
          className="mt-4 w-full py-2.5 text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl transition cursor-pointer"
        >
          Close Card
        </button>
      )}
    </div>
  );
};
