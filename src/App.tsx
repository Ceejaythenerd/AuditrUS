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
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-4">
        {showSignUp ? (
          <SignUpForm onToggle={() => setShowSignUp(false)} />
        ) : (
          <LoginForm onToggle={() => setShowSignUp(true)} />
        )}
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
        {activeView === 'time' && <TimeTrackingView />}
        {activeView === 'reports' && (
          <div className="p-8 bg-slate-100 dark:bg-slate-900 dark:text-slate-100 min-h-full">
            <h1 className="text-3xl font-bold text-gray-900 mb-4 dark:text-slate-100">Reports & Analytics</h1>
            <p className="text-gray-600 dark:text-slate-300">Advanced reporting features coming soon.</p>
          </div>
        )}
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
