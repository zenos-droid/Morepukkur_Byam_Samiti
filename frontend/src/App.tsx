import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './components/LoginPage';
import { Navbar } from './components/Navbar';
import { AdminDashboard } from './components/AdminDashboard';
import { MembersManagement } from './components/MembersManagement';
import { PaymentHistoryView } from './components/PaymentHistoryView';
import { AdminsManagement } from './components/AdminsManagement';
import { SettingsView } from './components/SettingsView';
import { MemberDashboard } from './components/MemberDashboard';
import { DigitalIdCard } from './components/DigitalIdCard';
import { QRScannerModal } from './components/QRScannerModal';
import { ReceiptModal } from './components/ReceiptModal';
import { Payment, User } from './types';
import { Loader2 } from 'lucide-react';

const MainLayout: React.FC = () => {
  const { user, isLoading } = useAuth();

  // Admin tabs: dashboard | members | payments | admins | settings
  // Member tabs: dues | history | idcard
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [memberFilter, setMemberFilter] = useState<string>('ALL');

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [activeReceipt, setActiveReceipt] = useState<Payment | null>(null);
  const [viewingIdCardUser, setViewingIdCardUser] = useState<User | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 animate-spin text-emerald-500 mx-auto" />
          <p className="text-sm font-bold tracking-wide">
            MOREPUKUR BYAM SAMITI
          </p>
          <p className="text-xs text-slate-400">Loading club system...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const isAdmin = user.role === 'ADMIN';

  // Navigate to members tab with pre-set filter
  const handleNavigateToMembers = (filter = 'ALL') => {
    setMemberFilter(filter);
    setActiveTab('members');
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col">
      {/* Header Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenScanner={isAdmin ? () => setIsScannerOpen(true) : undefined}
        onOpenMyIdCard={() => setViewingIdCardUser(user)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {isAdmin ? (
          <>
            {activeTab === 'dashboard' && (
              <AdminDashboard
                onOpenScanner={() => setIsScannerOpen(true)}
                onNavigateToMembers={handleNavigateToMembers}
              />
            )}
            {activeTab === 'members' && (
              <MembersManagement initialPaymentFilter={memberFilter} />
            )}
            {activeTab === 'payments' && <PaymentHistoryView />}
            {activeTab === 'admins' && <AdminsManagement />}
            {activeTab === 'settings' && <SettingsView />}
          </>
        ) : (
          <>
            {activeTab === 'dues' && (
              <MemberDashboard
                onNavigateToHistory={() => setActiveTab('history')}
                onNavigateToIdCard={() => setActiveTab('idcard')}
              />
            )}
            {activeTab === 'history' && <PaymentHistoryView />}
            {activeTab === 'idcard' && (
              <div className="flex justify-center py-6">
                <DigitalIdCard user={user} />
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white/80 backdrop-blur-xs py-4 text-center text-xs text-slate-500">
        <p className="font-semibold text-slate-700">
          MOREPUKUR BYAM SAMITI (MBS) • Established 1978
        </p>
        <p className="text-[11px] text-slate-400 mt-0.5">
          "এটা আমাদের সবার ক্লাব এবং আমরা সবাই এর পরিবার"
        </p>
      </footer>

      {/* Admin QR Scanner Modal */}
      {isScannerOpen && (
        <QRScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onPaymentSuccess={(payment) => {
            setActiveReceipt(payment);
          }}
        />
      )}

      {/* Digital Receipt Modal */}
      {activeReceipt && (
        <ReceiptModal
          payment={activeReceipt}
          onClose={() => setActiveReceipt(null)}
        />
      )}

      {/* Digital ID Card Modal */}
      {viewingIdCardUser && (
        <div
          id="global-idcard-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
          onClick={() => setViewingIdCardUser(null)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <DigitalIdCard
              user={viewingIdCardUser}
              onClose={() => setViewingIdCardUser(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}
