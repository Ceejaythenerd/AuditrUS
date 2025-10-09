import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { CheckCircle, FileText, Clock, TrendingUp } from 'lucide-react';

interface EngagementProgressProps {
  engagementId: string;
}

export function EngagementProgress({ engagementId }: EngagementProgressProps) {
  const [stats, setStats] = useState({
    totalWorkpapers: 0,
    approvedWorkpapers: 0,
    totalHours: 0,
    budgetedHours: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, [engagementId]);

  const fetchStats = async () => {
    const [workpapersResult, approvedResult, hoursResult, budgetResult] = await Promise.all([
      supabase
        .from('workpapers')
        .select('id', { count: 'exact', head: true })
        .eq('engagement_id', engagementId),

      supabase
        .from('workpapers')
        .select('id', { count: 'exact', head: true })
        .eq('engagement_id', engagementId)
        .eq('status', 'approved'),

      supabase
        .from('time_entries')
        .select('hours')
        .eq('engagement_id', engagementId),

      supabase
        .from('engagement_budgets')
        .select('budgeted_hours')
        .eq('engagement_id', engagementId)
        .maybeSingle(),
    ]);

    const totalHours = hoursResult.data?.reduce((sum, entry) => sum + Number(entry.hours), 0) || 0;
    const budgetedHours = budgetResult.data?.budgeted_hours || 0;

    setStats({
      totalWorkpapers: workpapersResult.count || 0,
      approvedWorkpapers: approvedResult.count || 0,
      totalHours,
      budgetedHours: Number(budgetedHours),
    });
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white rounded-lg shadow p-4 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
            <div className="h-8 bg-gray-200 rounded w-1/2"></div>
          </div>
        ))}
      </div>
    );
  }

  const completionPercentage =
    stats.totalWorkpapers > 0
      ? Math.round((stats.approvedWorkpapers / stats.totalWorkpapers) * 100)
      : 0;

  const hoursUtilization =
    stats.budgetedHours > 0
      ? Math.round((stats.totalHours / stats.budgetedHours) * 100)
      : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center gap-2 text-gray-600 mb-2">
          <FileText className="h-4 w-4" />
          <span className="text-sm font-medium">Workpapers</span>
        </div>
        <p className="text-2xl font-bold text-gray-900">
          {stats.approvedWorkpapers}/{stats.totalWorkpapers}
        </p>
        <div className="mt-2">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full transition-all"
              style={{ width: `${completionPercentage}%` }}
            ></div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center gap-2 text-gray-600 mb-2">
          <CheckCircle className="h-4 w-4" />
          <span className="text-sm font-medium">Completion</span>
        </div>
        <p className="text-2xl font-bold text-gray-900">{completionPercentage}%</p>
        <p className="text-xs text-gray-500 mt-1">Approved workpapers</p>
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center gap-2 text-gray-600 mb-2">
          <Clock className="h-4 w-4" />
          <span className="text-sm font-medium">Hours</span>
        </div>
        <p className="text-2xl font-bold text-gray-900">{stats.totalHours.toFixed(1)}</p>
        <p className="text-xs text-gray-500 mt-1">
          {stats.budgetedHours > 0 ? `of ${stats.budgetedHours} budgeted` : 'No budget set'}
        </p>
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center gap-2 text-gray-600 mb-2">
          <TrendingUp className="h-4 w-4" />
          <span className="text-sm font-medium">Budget</span>
        </div>
        <p
          className={`text-2xl font-bold ${
            hoursUtilization > 100
              ? 'text-red-600'
              : hoursUtilization > 80
              ? 'text-amber-600'
              : 'text-green-600'
          }`}
        >
          {stats.budgetedHours > 0 ? `${hoursUtilization}%` : 'N/A'}
        </p>
        <p className="text-xs text-gray-500 mt-1">Budget utilization</p>
      </div>
    </div>
  );
}
