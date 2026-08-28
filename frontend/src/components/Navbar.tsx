import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  QrCode,
  Shield,
  Settings,
  LogOut,
  User as UserIcon,
  ChevronDown,
  Sparkles,
  IdCard,
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenScanner?: () => void;
  onOpenMyIdCard?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenScanner,
  onOpenMyIdCard,
}) => {
  const { user, logout, login } = useAuth();
  const [showDemoMenu, setShowDemoMenu] = useState<boolean>(false);
  const [isSwitching, setIsSwitching] = useState<boolean>(false);

  if (!user) return null;

  const isAdmin = user.role === 'ADMIN';

  // Demo accounts for instant test switching
  const demoAccounts = [
    { label: 'Admin 1: Subrata Ghosh', phone: '9830011221', pass: 'admin@mbs2026', role: 'ADMIN' },
    { label: 'Admin 2: Anupam Mukherjee', phone: '9830011222', pass: 'admin@mbs2026', role: 'ADMIN' },
    { label: 'Member: Rahul Karmakar (Unpaid Aug)', phone: '9876543210', pass: 'member@mbs2026', role: 'MEMBER' },
    { label: 'Member: Souvik Das (Fully Paid)', phone: '9876543211', pass: 'member@mbs2026', role: 'MEMBER' },
    { label: 'Member: Amitava (3 Months Unpaid)', phone: '9876543212', pass: 'member@mbs2026', role: 'MEMBER' },
  ];

  const handleQuickSwitch = async (phone: string, pass: string) => {
    setIsSwitching(true);
    setShowDemoMenu(false);
    try {
      await login(phone, pass);
    } catch (e) {
      console.error('Quick switch failed:', e);
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      {/* Top Banner with Bengali Motto */}
      <div className="bg-slate-900 text-slate-200 px-4 py-1.5 text-xs flex items-center justify-between">
        <div className="flex items-center gap-2 max-w-xl truncate">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="font-semibold text-emerald-400">MOREPUKUR BYAM SAMITI</span>
          <span className="hidden sm:inline text-slate-400">•</span>
          <span className="text-slate-300 font-medium italic truncate">
            "এটা আমাদের সবার ক্লাব এবং আমরা সবাই এর পরিবার"
          </span>
        </div>

        {/* Quick Demo Switcher */}
        <div className="relative">
          <button
            id="btn-quick-switch-menu"
            onClick={() => setShowDemoMenu(!showDemoMenu)}
            className="flex items-center gap-1.5 text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-500/30 transition cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-amber-400" />
            <span>Switch Account</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          {showDemoMenu && (
            <div
              id="demo-accounts-dropdown"
              className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-1.5 z-50 text-xs"
            >
              <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase border-b border-slate-800">
                Quick Test Accounts
              </div>
              {demoAccounts.map((acc, i) => (
                <button
                  key={i}
                  id={`btn-switch-${acc.phone}`}
                  onClick={() => handleQuickSwitch(acc.phone, acc.pass)}
                  disabled={isSwitching}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-200 hover:text-white transition flex items-center justify-between cursor-pointer"
                >
                  <div className="truncate">
                    <p className="font-semibold leading-tight truncate">{acc.label}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{acc.phone}</p>
                  </div>
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                      acc.role === 'ADMIN'
                        ? 'bg-amber-950 text-amber-400 border border-amber-800'
                        : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    }`}
                  >
                    {acc.role}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Club Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-800 text-white flex items-center justify-center font-black text-base shadow-md shadow-emerald-800/20">
              MBS
            </div>
            <div>
              <h1 className="font-black text-base text-slate-900 tracking-tight uppercase leading-none">
                MOREPUKUR BYAM SAMITI
              </h1>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Membership & Monthly Fee System
              </p>
            </div>
          </div>

          {/* Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center space-x-1 text-xs font-semibold">
            {isAdmin ? (
              <>
                <button
                  id="nav-admin-dashboard"
                  onClick={() => setActiveTab('dashboard')}
                  className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer ${
                    activeTab === 'dashboard'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard</span>
                </button>

                <button
                  id="nav-admin-members"
                  onClick={() => setActiveTab('members')}
                  className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer ${
                    activeTab === 'members'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Members</span>
                </button>

                <button
                  id="nav-admin-payments"
                  onClick={() => setActiveTab('payments')}
                  className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer ${
                    activeTab === 'payments'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Payment History</span>
                </button>

                <button
                  id="nav-admin-admins"
                  onClick={() => setActiveTab('admins')}
                  className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer ${
                    activeTab === 'admins'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Shield className="w-4 h-4" />
                  <span>Admins</span>
                </button>

                <button
                  id="nav-admin-settings"
                  onClick={() => setActiveTab('settings')}
                  className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer ${
                    activeTab === 'settings'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  <span>Settings & Logs</span>
                </button>
              </>
            ) : (
              <>
                <button
                  id="nav-member-dues"
                  onClick={() => setActiveTab('dues')}
                  className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer ${
                    activeTab === 'dues'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>My Dues & Pay</span>
                </button>

                <button
                  id="nav-member-history"
                  onClick={() => setActiveTab('history')}
                  className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer ${
                    activeTab === 'history'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Payment History</span>
                </button>

                <button
                  id="nav-member-id-card"
                  onClick={() => setActiveTab('idcard')}
                  className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer ${
                    activeTab === 'idcard'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <IdCard className="w-4 h-4" />
                  <span>Digital ID Card</span>
                </button>
              </>
            )}
          </nav>

          {/* Right Actions & User Chip */}
          <div className="flex items-center space-x-2.5">
            {isAdmin && onOpenScanner && (
              <button
                id="btn-nav-scan-qr"
                onClick={onOpenScanner}
                className="px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-700/20 transition cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                <span className="hidden sm:inline">Scan Cash QR</span>
              </button>
            )}

            {/* Profile & ID quick access */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <button
                id="btn-user-id-card"
                onClick={onOpenMyIdCard}
                title="View Digital ID Card"
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
              >
                <IdCard className="w-4 h-4" />
              </button>

              <div className="hidden sm:block text-right">
                <span className="block text-xs font-bold text-slate-900 leading-tight">
                  {user.fullName}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {user.memberId}
                </span>
              </div>

              <button
                id="btn-logout"
                onClick={logout}
                title="Sign Out"
                className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Tabs */}
        <div className="flex md:hidden overflow-x-auto py-2 border-t border-slate-100 gap-1 text-xs font-semibold">
          {isAdmin ? (
            <>
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  activeTab === 'dashboard' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setActiveTab('members')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  activeTab === 'members' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                Members
              </button>
              <button
                onClick={() => setActiveTab('payments')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  activeTab === 'payments' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                Payments
              </button>
              <button
                onClick={() => setActiveTab('admins')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  activeTab === 'admins' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                Admins
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  activeTab === 'settings' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                Settings
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setActiveTab('dues')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  activeTab === 'dues' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                My Dues & Pay
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  activeTab === 'history' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                Payment History
              </button>
              <button
                onClick={() => setActiveTab('idcard')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  activeTab === 'idcard' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                Digital ID Card
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
