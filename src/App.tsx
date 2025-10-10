import { useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { LoginForm } from './components/auth/LoginForm';
import { SignUpForm } from './components/auth/SignUpForm';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardView } from './components/dashboard/DashboardView';
import { ClientsView } from './components/clients/ClientsView';
import { EngagementsView } from './components/engagements/EngagementsView';
import { WorkpapersView } from './components/workpapers/WorkpapersView';
import { TimeTrackingView } from './components/time/TimeTrackingView';
import { GlobalSearch } from './components/search/GlobalSearch';
import { NotificationBell } from './components/notifications/NotificationBell';
import { NotificationsView } from './components/notifications/NotificationsView';
import { SettingsView } from './components/settings/SettingsView';
import { ProfileView } from './components/profile/ProfileView';
import { TeamManagementView } from './components/team/TeamManagementView';
import { ReportsView } from './components/reports/ReportsView';
import { TaxAuditView } from './components/tax/TaxAuditView';

function AppContent() {
  const { user, profile, loading } = useAuth();
  const [showSignUp, setShowSignUp] = useState(false);
  const [activeView, setActiveView] = useState('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string | undefined>();
  const [selectedEngagementId, setSelectedEngagementId] = useState<string | undefined>();
  const { isDark, toggleTheme } = useTheme();
  const layoutClassName = useMemo(() => (isDark ? 'dark' : ''), [isDark]);

  console.log('Auth State:', { loading, user, profile });

  const handleViewChange = (view: string, id?: string) => {
    setActiveView(view);

    if (view === 'engagements' && id) {
      setSelectedClientId(id);
      setSelectedEngagementId(undefined);
    } else if (view === 'workpapers' && id) {
      setSelectedEngagementId(id);
      setSelectedClientId(undefined);
    } else if (view === 'clients') {
      setSelectedClientId(undefined);
      setSelectedEngagementId(undefined);
    } else if (view === 'profile') {
      setSelectedClientId(undefined);
      setSelectedEngagementId(undefined);
    }
  };

  if (loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900">
        <div className="absolute inset-0 opacity-40">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-500/40 blur-3xl" />
          <div className="pointer-events-none absolute bottom-[-120px] left-1/4 h-72 w-72 rounded-full bg-indigo-500/30 blur-3xl" />
          <div className="pointer-events-none absolute top-1/4 right-[-80px] h-64 w-64 rounded-full bg-sky-400/20 blur-3xl" />
        </div>
        <div className="relative flex flex-col items-center gap-6 rounded-3xl border border-white/10 bg-white/5 px-12 py-14 text-center shadow-[0_40px_120px_-40px_rgba(15,23,42,0.6)] backdrop-blur-xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-100">
            AuditrUS
          </div>
          <div className="relative h-20 w-20">
            <div className="absolute inset-0 rounded-full border-2 border-blue-200/50" />
            <div className="absolute inset-2 rounded-full border-2 border-indigo-300/60 animate-[spin_8s_linear_infinite]" />
            <div className="absolute inset-4 rounded-full border-2 border-transparent border-t-2 border-blue-400 animate-[spin_2s_linear_infinite]" />
            <div className="absolute inset-6 rounded-full border-2 border-transparent border-t-2 border-sky-400 animate-[spin_3.5s_linear_infinite_reverse]" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="h-3.5 w-3.5 rounded-full bg-emerald-300 animate-[pulse_2.4s_ease-in-out_infinite] shadow-[0_0_12px_rgba(74,222,128,0.6)]" />
            </div>
          </div>
          <div className="space-y-2">
            <span className="block text-sm font-semibold uppercase tracking-[0.28em] text-blue-100/90">
              Audit with Clarity. Collaborate with Confidence.
            </span>
            <span className="block text-sm font-medium text-slate-200">
              Preparing your secure workspace...
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 text-left text-xs text-blue-100/70 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Checking credentials
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Syncing firm policies
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Updating dashboards
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Loading engagement data
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-4">
        <div className="absolute inset-0 opacity-40">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-blue-500/40 blur-3xl" />
          <div className="pointer-events-none absolute bottom-[-140px] left-1/4 h-80 w-80 rounded-full bg-indigo-500/30 blur-3xl" />
          <div className="pointer-events-none absolute top-1/3 right-[-100px] h-72 w-72 rounded-full bg-sky-400/25 blur-3xl" />
        </div>
        <div className="relative w-full max-w-6xl">
          {showSignUp ? (
            <SignUpForm onToggle={() => setShowSignUp(false)} />
          ) : (
            <LoginForm onToggle={() => setShowSignUp(true)} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`${layoutClassName} flex h-screen bg-slate-100 overflow-hidden dark:bg-slate-900 dark:text-slate-100`}>
      <Sidebar activeView={activeView} onViewChange={handleViewChange} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between dark:bg-slate-800 dark:border-slate-700">
          <GlobalSearch onNavigate={handleViewChange} />
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors bg-gray-900 text-white hover:bg-gray-700 dark:bg-slate-200 dark:text-slate-900 dark:border-slate-300 dark:hover:bg-slate-300"
            >
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </button>
            <NotificationBell onOpenNotifications={() => handleViewChange('notifications')} />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900">
        {activeView === 'dashboard' && <DashboardView onNavigate={handleViewChange} />}
        {activeView === 'clients' && <ClientsView onViewChange={handleViewChange} />}
        {activeView === 'engagements' && (
          <EngagementsView
            clientId={selectedClientId}
            onViewChange={handleViewChange}
          />
        )}
        {activeView === 'workpapers' && (
          <WorkpapersView engagementId={selectedEngagementId} />
        )}
        {activeView === 'tax' && <TaxAuditView />}
        {activeView === 'time' && <TimeTrackingView />}
        {activeView === 'reports' && <ReportsView />}
        {activeView === 'notifications' && <NotificationsView />}
        {activeView === 'team' && <TeamManagementView />}
        {activeView === 'settings' && <SettingsView />}
        {activeView === 'profile' && <ProfileView />}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
