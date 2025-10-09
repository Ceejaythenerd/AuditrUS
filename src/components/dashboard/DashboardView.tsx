import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { TrendingUp, Users, FileText, CheckCircle, ChevronDown } from 'lucide-react';
import { ActivityFeed } from './ActivityFeed';

interface DashboardViewProps {
  onNavigate?: (view: string, id?: string, secondaryId?: string) => void;
}

type SectionKey = 'stats' | 'deadlines' | 'activity';

interface DeadlineItem {
  id: string;
  name: string;
  deadline: string;
  type: 'engagement' | 'workpaper';
}

function getDaysDifference(targetDate: string) {
  const target = new Date(targetDate);
  const diffMs = target.getTime() - Date.now();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

function formatDisplayDate(targetDate: string) {
  return new Date(targetDate).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const { profile } = useAuth();
  const [collapsedSections, setCollapsedSections] = useState<Set<SectionKey>>(new Set());

  const toggleSection = (section: SectionKey) => {
    setCollapsedSections((prev) => {
      const newSet = new Set(prev);
      newSet.has(section) ? newSet.delete(section) : newSet.add(section);
      return newSet;
    });
  };

  return (
    <div className="flex h-full bg-slate-100 dark:bg-slate-900">
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-slate-100">AuditrUS Dashboard</h1>
          <p className="mt-1 text-sm text-gray-600 sm:text-base dark:text-slate-300">Welcome back to AuditrUS, {profile?.full_name}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <button
              type="button"
              onClick={() => onNavigate?.('profile')}
              className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-blue-600 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 dark:border-blue-500/40 dark:bg-slate-800 dark:text-blue-200 dark:hover:bg-blue-500/10"
            >
              View profile
            </button>
          </div>
        </header>

        <DashboardSection
          title="Key Metrics"
          sectionKey="stats"
          isCollapsed={collapsedSections.has('stats')}
          toggleCollapse={toggleSection}
        >
          <StatsGrid onNavigate={onNavigate} />
        </DashboardSection>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <DashboardSection
              title="Upcoming Deadlines"
              sectionKey="deadlines"
              isCollapsed={collapsedSections.has('deadlines')}
              toggleCollapse={toggleSection}
            >
              <DeadlinesList />
            </DashboardSection>
          </div>

          <div>
            <DashboardSection
              title="Recent Activity"
              sectionKey="activity"
              isCollapsed={collapsedSections.has('activity')}
              toggleCollapse={toggleSection}
            >
              <ActivityFeed onNavigate={onNavigate} />
            </DashboardSection>
          </div>
        </div>
      </div>
    </div>
  );
}

interface StatsGridProps {
  onNavigate?: (view: string, id?: string, secondaryId?: string) => void;
}

function StatsGrid({ onNavigate }: StatsGridProps) {
  const { profile } = useAuth();
  const [stats, setStats] = useState({ activeEngagements: 0, totalWorkpapers: 0, pendingReviews: 0, teamMembers: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.firm_id) fetchStats();
  }, [profile]);

  const fetchStats = async () => {
    if (!profile?.firm_id) return;
    try {
      const [engagements, workpapers, reviews, team] = await Promise.all([
        supabase.from('engagements').select('id', { count: 'exact' }).eq('firm_id', profile.firm_id).neq('status', 'complete'),
        supabase.from('workpapers').select('id', { count: 'exact' }).eq('firm_id', profile.firm_id),
        supabase.from('workpapers').select('id', { count: 'exact' }).eq('firm_id', profile.firm_id).eq('status', 'in_review'),
        supabase.from('profiles').select('id', { count: 'exact' }).eq('firm_id', profile.firm_id).eq('is_active', true),
      ]);
      setStats({ activeEngagements: engagements.count || 0, totalWorkpapers: workpapers.count || 0, pendingReviews: reviews.count || 0, teamMembers: team.count || 0 });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      name: 'Active Engagements',
      value: stats.activeEngagements,
      icon: TrendingUp,
      color: 'bg-blue-500',
      onClick: () => onNavigate?.('engagements'),
    },
    {
      name: 'Total Workpapers',
      value: stats.totalWorkpapers,
      icon: FileText,
      color: 'bg-green-500',
      onClick: () => onNavigate?.('workpapers'),
    },
    {
      name: 'Pending Reviews',
      value: stats.pendingReviews,
      icon: CheckCircle,
      color: 'bg-amber-500',
      onClick: () => onNavigate?.('workpapers'),
    },
    {
      name: 'Team Members',
      value: stats.teamMembers,
      icon: Users,
      color: 'bg-violet-500',
      onClick: () => onNavigate?.('team'),
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="animate-pulse rounded-lg bg-white p-6 shadow">
            <div className="mb-4 h-12 w-12 rounded bg-gray-200"></div>
            <div className="mb-2 h-4 w-3/4 rounded bg-gray-200"></div>
            <div className="h-8 w-1/2 rounded bg-gray-200"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {statCards.map((stat) => (
        <button
          key={stat.name}
          type="button"
          onClick={stat.onClick}
          className="rounded-lg bg-white p-6 text-left shadow transition-all hover:-translate-y-1 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:bg-slate-800 dark:shadow-slate-900/50"
        >
          <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-lg ${stat.color}`}>
            <stat.icon className="h-6 w-6 text-white" />
          </div>
          <p className="font-medium text-gray-600 dark:text-slate-300">{stat.name}</p>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-slate-100">{stat.value}</p>
        </button>
      ))}
    </div>
  );
}

function DeadlinesList() {
  const { profile } = useAuth();
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.firm_id) fetchDeadlines();
  }, [profile]);

  const fetchDeadlines = async () => {
    if (!profile?.firm_id) return;
    try {
      const { data, error } = await supabase.rpc('get_upcoming_deadlines', {
        p_firm_id: profile.firm_id,
        p_limit: 5,
      });
      if (error) throw error;
      setDeadlines(data || []);
    } catch (error) {
      console.error('Error fetching deadlines:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="flex animate-pulse items-center space-x-4">
            <div className="h-10 w-10 rounded-full bg-gray-200 dark:bg-slate-700"></div>
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-full rounded bg-gray-200 dark:bg-slate-700"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (deadlines.length === 0) {
    return <p className="text-gray-500 dark:text-slate-400">No upcoming deadlines.</p>;
  }

  return (
    <ul className="space-y-4">
      {deadlines.map((item) => (
        <DeadlineItemComponent key={item.id} item={item} />
      ))}
    </ul>
  );
}

function DeadlineItemComponent({ item }: { item: DeadlineItem }) {
  const daysLeft = getDaysDifference(item.deadline);
  const isOverdue = daysLeft < 0;
  const urgencyColor = daysLeft <= 3 ? 'text-red-500' : daysLeft <= 7 ? 'text-amber-500' : 'text-gray-500';

  return (
    <li className="flex items-center space-x-4 rounded-lg p-3 transition-colors hover:bg-gray-50 dark:hover:bg-slate-800">
      <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${item.type === 'engagement' ? 'bg-blue-100 dark:bg-blue-500/20' : 'bg-green-100 dark:bg-emerald-500/20'}`}>
        {item.type === 'engagement' ? <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-300" /> : <FileText className="h-5 w-5 text-green-600 dark:text-emerald-300" />}
      </div>
      <div className="flex-1">
        <p className="font-medium text-gray-800 dark:text-slate-100">{item.name}</p>
        <p className={`text-sm ${urgencyColor.replace('text-gray-500', 'text-slate-400 dark:text-slate-400')}`}>
          {isOverdue ? `Overdue by ${Math.abs(daysLeft)} days` : `Due in ${daysLeft} days`} ({formatDisplayDate(item.deadline)})
        </p>
      </div>
    </li>
  );
}

function DashboardSection({ title, sectionKey, isCollapsed, toggleCollapse, children }: {
  title: string;
  sectionKey: SectionKey;
  isCollapsed: boolean;
  toggleCollapse: (key: SectionKey) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg bg-white shadow dark:bg-slate-800 dark:shadow-slate-900/40">
      <button
        className="flex w-full items-center justify-between p-4 sm:p-6 text-gray-900 dark:text-slate-100"
        onClick={() => toggleCollapse(sectionKey)}
      >
        <h2 className="text-lg font-bold">{title}</h2>
        <ChevronDown className={`transform transition-transform ${isCollapsed ? '' : 'rotate-180'}`} />
      </button>
      {!isCollapsed && <div className="px-4 pb-4 sm:px-6 sm:pb-6 text-gray-700 dark:text-slate-200">{children}</div>}
    </div>
  );
}
