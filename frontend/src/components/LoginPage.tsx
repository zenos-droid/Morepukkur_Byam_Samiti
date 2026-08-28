import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Lock,
  Phone,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Users,
  CreditCard,
  QrCode,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();

  const [phone, setPhone] = useState<string>('9830011221');
  const [password, setPassword] = useState<string>('admin@mbs2026');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await login(phone, password);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your phone number and password.');
    } finally {
      setIsLoading(false);
    }
  };

  // Demo accounts for instant testing
  const demoAccounts = [
    {
      title: 'Admin 1 (Subrata Ghosh)',
      phone: '9830011221',
      pass: 'admin@mbs2026',
      role: 'ADMIN',
      desc: 'Full administrative access, QR scanner & fee controls',
    },
    {
      title: 'Admin 2 (Anupam Mukherjee)',
      phone: '9830011222',
      pass: 'admin@mbs2026',
      role: 'ADMIN',
      desc: 'Equal administrative authority',
    },
    {
      title: 'Member: Rahul Karmakar',
      phone: '9876543210',
      pass: 'member@mbs2026',
      role: 'MEMBER',
      desc: 'August 2026 fee unpaid (fine applied)',
    },
    {
      title: 'Member: Souvik Das',
      phone: '9876543211',
      pass: 'member@mbs2026',
      role: 'MEMBER',
      desc: 'All monthly fees fully paid',
    },
    {
      title: 'Member: Amitava Roy',
      phone: '9876543212',
      pass: 'member@mbs2026',
      role: 'MEMBER',
      desc: 'Multiple unpaid months (June, July, August)',
    },
  ];

  const handleSelectDemo = (dPhone: string, dPass: string) => {
    setPhone(dPhone);
    setPassword(dPass);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between text-slate-100 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-teal-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Banner Tagline */}
      <div className="w-full bg-slate-900/80 backdrop-blur-md border-b border-slate-800 py-2.5 px-4 text-center">
        <p className="text-xs font-semibold text-emerald-400">
          "এটা আমাদের সবার ক্লাব এবং আমরা সবাই এর পরিবার"
        </p>
      </div>

      {/* Main Form Center Box */}
      <div className="max-w-4xl mx-auto px-4 py-8 w-full flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Side: Brand & Organization Info */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Official Organization Portal</span>
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white uppercase">
                MOREPUKUR BYAM SAMITI
              </h1>
              <p className="text-slate-400 text-sm font-normal max-w-md">
                Official Club Membership, Monthly Fee Collection, Digital ID, and Admin Verification System.
              </p>
            </div>

            {/* Feature Highlights */}
            <div className="space-y-3 pt-2 max-w-md hidden sm:block">
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-emerald-400 shrink-0">
                  <CreditCard className="w-4 h-4" />
                </div>
                <span>Automated monthly dues & dynamic late fine calculation</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-emerald-400 shrink-0">
                  <QrCode className="w-4 h-4" />
                </div>
                <span>Single-use dynamic QR cash verification with admin scanner</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-emerald-400 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span>Tamper-evident audit logs & digital verifiable receipts</span>
              </div>
            </div>
          </div>

          {/* Right Side: Login Form Card */}
          <div className="lg:col-span-6">
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-6">
              <div>
                <h2 className="text-xl font-black text-white">Member & Admin Sign In</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Enter your registered 10-digit mobile number and password
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Phone Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 block">
                    Phone Number (Login ID)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      id="input-login-phone"
                      type="tel"
                      required
                      placeholder="10-digit mobile number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-white text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 block">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      id="input-login-password"
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-white text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {error && (
                  <div className="p-3 bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  id="btn-submit-login"
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-900/30 transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>Sign In to MBS Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Instant Test Accounts Strip */}
              <div className="pt-3 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-400 uppercase tracking-wider">
                    Instant Demo Accounts
                  </span>
                  <span className="text-slate-500">1-click fill</span>
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  {demoAccounts.map((acc, idx) => (
                    <button
                      key={idx}
                      id={`btn-demo-fill-${acc.phone}`}
                      type="button"
                      onClick={() => handleSelectDemo(acc.phone, acc.pass)}
                      className="w-full text-left p-2 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800/80 transition flex items-center justify-between text-xs cursor-pointer group"
                    >
                      <div className="truncate pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-200 group-hover:text-white truncate">
                            {acc.title}
                          </span>
                          <span
                            className={`text-[9px] px-1 py-0.2 rounded font-bold uppercase ${
                              acc.role === 'ADMIN'
                                ? 'bg-amber-950 text-amber-400 border border-amber-800'
                                : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            }`}
                          >
                            {acc.role}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {acc.desc}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/80 px-2 py-1 rounded border border-emerald-800 shrink-0">
                        Use
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="w-full py-4 text-center text-xs text-slate-400 border-t border-slate-900 bg-slate-950/60">
        MOREPUKUR BYAM SAMITI • Established 1978 • All Rights Reserved
      </div>
    </div>
  );
};
