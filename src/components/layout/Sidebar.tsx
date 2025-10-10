import {
  LayoutDashboard,
  Users,
  FileText,
  FolderOpen,
  Settings,
  LogOut,
  Building2,
  Clock,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface SidebarProps {
  activeView: string;
  onViewChange: (view: string) => void;
}

export function Sidebar({ activeView, onViewChange }: SidebarProps) {
  const { profile, signOut } = useAuth();

  const navigation = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'clients', name: 'Clients', icon: Building2 },
    { id: 'engagements', name: 'Engagements', icon: FolderOpen },
    { id: 'workpapers', name: 'Workpapers', icon: FileText },
    { id: 'tax', name: 'Tax Audit', icon: FileText },
    { id: 'time', name: 'Time Tracking', icon: Clock },
    { id: 'reports', name: 'Reports', icon: BarChart3 },
    { id: 'team', name: 'Team', icon: Users },
    { id: 'settings', name: 'Settings', icon: Settings },
  ];

  return (
    <div className="w-64 bg-slate-900 text-white h-screen flex flex-col dark:bg-slate-950 dark:text-slate-100">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-xl font-bold">AuditrUS</h1>
        <p className="text-sm text-slate-400 mt-1 dark:text-slate-500">Professional Edition</p>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="font-medium">{item.name}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t auditrus-panel bg-slate-900/80 dark:border-slate-800">
        <button
          type="button"
          onClick={() => onViewChange('profile')}
          className="flex w-full items-center gap-3 rounded-lg px-4 py-3 mb-2 text-left transition-colors hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-slate-900"
        >
          <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold text-white">
            {profile?.full_name?.charAt(0) || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{profile?.full_name}</p>
            <p className="text-xs text-slate-400 capitalize dark:text-slate-500">{profile?.role}</p>
          </div>
        </button>
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-colors dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
        >
          <LogOut className="h-5 w-5" />
          <span className="font-medium">Sign Out</span>
        </button>
      </div>
    </div>
  );
}
