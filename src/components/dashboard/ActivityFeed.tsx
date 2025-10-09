import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { FileText, Users, CheckCircle, FolderOpen, MessageSquare, Clock } from 'lucide-react';

interface ActivityFeedProps {
  onNavigate?: (view: string, id?: string, secondaryId?: string) => void;
}

type Activity = {
  id: string;
  firm_id: string;
  action_type: string;
  entity_name: string;
  created_at: string;
  profiles?: { full_name: string } | null;
};

export function ActivityFeed({ onNavigate }: ActivityFeedProps) {
  const { profile } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.firm_id) {
      fetchActivities();
    }
  }, [profile]);

  const fetchActivities = async () => {
    if (!profile?.firm_id) return;

    const { data, error } = await supabase
      .from('activities')
      .select(`
        *,
        profiles:profile_id (full_name)
      `)
      .eq('firm_id', profile.firm_id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      console.error('Error fetching activities:', error);
    } else {
      setActivities(data || []);
    }
    setLoading(false);
  };

  const getActivityIcon = (actionType: string) => {
    switch (actionType) {
      case 'workpaper_created':
      case 'workpaper_updated':
        return FileText;
      case 'engagement_created':
        return FolderOpen;
      case 'review_completed':
        return CheckCircle;
      case 'comment_added':
        return MessageSquare;
      case 'team_member_added':
        return Users;
      case 'time_entry_added':
        return Clock;
      default:
        return FileText;
    }
  };

  const getActivityColor = (actionType: string) => {
    switch (actionType) {
      case 'workpaper_created':
        return 'bg-blue-100 text-blue-600';
      case 'engagement_created':
        return 'bg-green-100 text-green-600';
      case 'review_completed':
        return 'bg-emerald-100 text-emerald-600';
      case 'comment_added':
        return 'bg-amber-100 text-amber-600';
      case 'team_member_added':
        return 'bg-violet-100 text-violet-600';
      case 'time_entry_added':
        return 'bg-slate-100 text-slate-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  const formatActionText = (activity: Activity) => {
    const userName = typeof activity.profiles === 'object' && activity.profiles?.full_name
      ? activity.profiles.full_name
      : 'Someone';

    switch (activity.action_type) {
      case 'workpaper_created':
        return `${userName} created workpaper "${activity.entity_name}"`;
      case 'workpaper_updated':
        return `${userName} updated workpaper "${activity.entity_name}"`;
      case 'engagement_created':
        return `${userName} created engagement "${activity.entity_name}"`;
      case 'review_completed':
        return `${userName} completed review of "${activity.entity_name}"`;
      case 'comment_added':
        return `${userName} commented on "${activity.entity_name}"`;
      case 'team_member_added':
        return `${userName} added team member to "${activity.entity_name}"`;
      case 'time_entry_added':
        return `${userName} logged time on "${activity.entity_name}"`;
      default:
        return `${userName} performed action on "${activity.entity_name}"`;
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const navigateForActivity = (activity: Activity) => {
    if (!onNavigate) return;

    switch (activity.action_type) {
      case 'engagement_created':
        onNavigate('engagements');
        break;
      case 'team_member_added':
        onNavigate('team');
        break;
      case 'time_entry_added':
        onNavigate('time');
        break;
      case 'workpaper_created':
      case 'workpaper_updated':
      case 'review_completed':
      case 'comment_added':
      default:
        onNavigate('workpapers');
        break;
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6 dark:bg-slate-800 dark:text-slate-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4 dark:text-slate-100">Recent Activity</h2>
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-start gap-3 animate-pulse">
              <div className="h-10 w-10 bg-gray-200 rounded-lg dark:bg-slate-700"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2 dark:bg-slate-700"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4 dark:bg-slate-700"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6 dark:bg-slate-800 dark:text-slate-100">
      <h2 className="text-xl font-bold text-gray-900 mb-4 dark:text-slate-100">Recent Activity</h2>

      {activities.length === 0 ? (
        <p className="text-gray-500 text-center py-8 dark:text-slate-400">No recent activity</p>
      ) : (
        <div className="space-y-4">
          {activities.map((activity) => {
            const Icon = getActivityIcon(activity.action_type);
            const colorClass = getActivityColor(activity.action_type);

            return (
              <button
                key={activity.id}
                type="button"
                onClick={() => navigateForActivity(activity)}
                className="flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors hover:-translate-y-0.5 hover:bg-gray-50 dark:hover:bg-slate-700/60"
              >
                <div className={`${colorClass} h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 dark:bg-slate-700/60`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-gray-900 dark:text-slate-100 whitespace-normal break-words">
                    {formatActionText(activity)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1 dark:text-slate-400">{formatTime(activity.created_at)}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
