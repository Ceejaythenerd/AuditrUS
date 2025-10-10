import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import {
  Loader2,
  BarChart3,
  PieChart,
  CalendarDays,
  FileBarChart,
  AlertTriangle,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';

interface EngagementSnapshot {
  id: string;
  name: string;
  status: 'planning' | 'fieldwork' | 'review' | 'complete';
  period_end: string;
}

interface WorkpaperSnapshot {
  id: string;
  status: 'draft' | 'prepared' | 'in_review' | 'changes_requested' | 'approved';
  hours_spent: number;
  updated_at: string;
}

interface TrialBalanceSnapshot {
  engagement_id: string;
  debit_balance: number;
  credit_balance: number;
}

export function ReportsView() {
  const { profile } = useAuth();
  const [engagements, setEngagements] = useState<EngagementSnapshot[]>([]);
  const [workpapers, setWorkpapers] = useState<WorkpaperSnapshot[]>([]);
  const [trialBalanceRows, setTrialBalanceRows] = useState<TrialBalanceSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile?.firm_id) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError('');
      const [engagementResponse, workpaperResponse, trialBalanceResponse] = await Promise.all([
        supabase
          .from('engagements')
          .select('id, name, status, period_end')
          .eq('firm_id', profile.firm_id)
          .order('period_end', { ascending: true }),
        supabase
          .from('workpapers')
          .select('id, status, hours_spent, updated_at')
          .eq('firm_id', profile.firm_id),
        supabase
          .from('trial_balances')
          .select('engagement_id, debit_balance, credit_balance')
          .eq('firm_id', profile.firm_id),
      ]);

      if (engagementResponse.error || workpaperResponse.error || trialBalanceResponse.error) {
        const messages = [
          engagementResponse.error?.message,
          workpaperResponse.error?.message,
          trialBalanceResponse.error?.message,
        ]
          .filter(Boolean)
          .join('\n');
        setError(messages || 'Unable to load analytics data.');
        setEngagements([]);
        setWorkpapers([]);
        setTrialBalanceRows([]);
      } else {
        setEngagements((engagementResponse.data ?? []) as EngagementSnapshot[]);
        setWorkpapers((workpaperResponse.data ?? []) as WorkpaperSnapshot[]);
        setTrialBalanceRows((trialBalanceResponse.data ?? []) as TrialBalanceSnapshot[]);
      }
      setLoading(false);
    };

    void fetchData();
  }, [profile?.firm_id]);

  const engagementMetrics = useMemo(() => {
    const total = engagements.length;
    const statusCounts = engagements.reduce(
      (acc, engagement) => {
        acc[engagement.status] = (acc[engagement.status] ?? 0) + 1;
        return acc;
      },
      {
        planning: 0,
        fieldwork: 0,
        review: 0,
        complete: 0,
      } as Record<EngagementSnapshot['status'], number>,
    );

    const upcoming = [...engagements]
      .filter((engagement) => {
        try {
          return new Date(engagement.period_end) >= new Date();
        } catch {
          return false;
        }
      })
      .sort((a, b) => new Date(a.period_end).getTime() - new Date(b.period_end).getTime())
      .slice(0, 4);

    return { total, statusCounts, upcoming };
  }, [engagements]);

  const workpaperMetrics = useMemo(() => {
    const total = workpapers.length;
    const statusCounts = workpapers.reduce(
      (acc, workpaper) => {
        acc[workpaper.status] = (acc[workpaper.status] ?? 0) + 1;
        return acc;
      },
      {
        draft: 0,
        prepared: 0,
        in_review: 0,
        changes_requested: 0,
        approved: 0,
      } as Record<WorkpaperSnapshot['status'], number>,
    );

    const totalHours = workpapers.reduce((sum, workpaper) => sum + (workpaper.hours_spent ?? 0), 0);
    const averageHours = total ? totalHours / total : 0;

    const recentlyUpdated = [...workpapers]
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, 5);

    return { total, statusCounts, totalHours, averageHours, recentlyUpdated };
  }, [workpapers]);

  const financialMetrics = useMemo(() => {
    const aggregates = trialBalanceRows.reduce(
      (acc, row) => {
        return {
          totalDebit: acc.totalDebit + (row.debit_balance ?? 0),
          totalCredit: acc.totalCredit + (row.credit_balance ?? 0),
        };
      },
      { totalDebit: 0, totalCredit: 0 },
    );

    const variance = aggregates.totalDebit - aggregates.totalCredit;
    const balanceStatus = Math.abs(variance) < 0.01 ? 'Balanced' : variance > 0 ? 'Debit heavy' : 'Credit heavy';

    return { ...aggregates, variance, balanceStatus };
  }, [trialBalanceRows]);

  if (!profile?.firm_id) {
    return (
      <div className="flex min-h-full items-center justify-center bg-slate-100 p-8 text-center dark:bg-slate-900 dark:text-slate-100">
        <div className="max-w-md space-y-4 rounded-2xl auditrus-panel bg-white p-6 dark:border-slate-800 dark:bg-slate-800">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
          <h2 className="text-xl font-semibold">Firm data required</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Link your profile to an auditing firm to unlock reports and analytics.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-100 p-6 dark:bg-slate-900 dark:text-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-8">
        <header className="rounded-2xl auditrus-panel bg-white p-6 dark:border-slate-800 dark:bg-slate-800">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-wide text-slate-500 dark:text-slate-400">Reports &amp; Analytics Portal</p>
              <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">Operational performance snapshot</h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Monitor engagement progress, review workload distribution, and validate trial balance integrity for your firm.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.open('mailto:insights@auditrus.com?subject=Custom%20report%20request', '_blank')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              Request custom report
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </header>

        {loading ? (
          <div className="flex h-48 items-center justify-center rounded-2xl auditrus-panel bg-white dark:border-slate-800 dark:bg-slate-800">
            <div className="inline-flex items-center gap-3 text-sm text-slate-500 dark:text-slate-300">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading analytics data…
            </div>
          </div>
        ) : (
          <>
            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-sm dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
                {error}
              </div>
            )}

            <section className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl auditrus-panel bg-white p-5 dark:border-slate-800 dark:bg-slate-800">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Active engagements</p>
                <div className="mt-3 flex items-end gap-3">
                  <span className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                    {engagementMetrics.total - engagementMetrics.statusCounts.complete}
                  </span>
                  <CalendarDays className="h-5 w-5 text-slate-400" />
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {engagementMetrics.statusCounts.review} in review • {engagementMetrics.statusCounts.fieldwork} in fieldwork
                </p>
              </div>

              <div className="rounded-2xl auditrus-panel bg-white p-5 dark:border-slate-800 dark:bg-slate-800">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Workpapers awaiting review</p>
                <div className="mt-3 flex items-end gap-3">
                  <span className="text-3xl font-bold text-amber-600 dark:text-amber-300">
                    {workpaperMetrics.statusCounts.in_review + workpaperMetrics.statusCounts.changes_requested}
                  </span>
                  <FileBarChart className="h-5 w-5 text-amber-400" />
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {workpaperMetrics.statusCounts.approved} approved • {workpaperMetrics.totalHours.toFixed(1)} total hours logged
                </p>
              </div>

              <div className="rounded-2xl auditrus-panel bg-white p-5 dark:border-slate-800 dark:bg-slate-800">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Trial balance health</p>
                <div className="mt-3 flex items-end gap-3">
                  <span className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                    {financialMetrics.balanceStatus}
                  </span>
                  <PieChart className="h-5 w-5 text-slate-400" />
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Δ {financialMetrics.variance.toFixed(2)} • Debit {financialMetrics.totalDebit.toFixed(2)} / Credit {financialMetrics.totalCredit.toFixed(2)}
                </p>
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-5">
              <div className="lg:col-span-3 space-y-4">
                <div className="rounded-2xl auditrus-panel bg-white p-6 dark:border-slate-800 dark:bg-slate-800">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Engagement funnel</h2>
                    <BarChart3 className="h-5 w-5 text-slate-400" />
                  </div>
                  <div className="mt-4 space-y-3 text-sm">
                    {Object.entries(engagementMetrics.statusCounts).map(([status, count]) => (
                      <div key={status} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                        <span className="capitalize">{status.replace('_', ' ')}</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl auditrus-panel bg-white p-6 dark:border-slate-800 dark:bg-slate-800">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Recently updated workpapers</h2>
                    <TrendingUp className="h-5 w-5 text-slate-400" />
                  </div>
                  <div className="mt-4 divide-y divide-slate-200 text-sm dark:divide-slate-700">
                    {workpaperMetrics.recentlyUpdated.length === 0 ? (
                      <p className="py-2 text-slate-500 dark:text-slate-400">No recent updates recorded.</p>
                    ) : (
                      workpaperMetrics.recentlyUpdated.map((workpaper) => (
                        <div key={workpaper.id} className="flex items-center justify-between py-2">
                          <div className="flex flex-col">
                            <span className="font-medium text-slate-900 dark:text-slate-100">{workpaper.id.slice(0, 8)}…</span>
                            <span className="text-xs capitalize text-slate-500 dark:text-slate-400">{workpaper.status.replace('_', ' ')}</span>
                          </div>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {new Date(workpaper.updated_at).toLocaleString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-4">
                <div className="rounded-2xl auditrus-panel bg-white p-6 dark:border-slate-800 dark:bg-slate-800">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Upcoming deadlines</h2>
                    <CalendarDays className="h-5 w-5 text-slate-400" />
                  </div>
                  <div className="mt-4 space-y-3 text-sm">
                    {engagementMetrics.upcoming.length === 0 ? (
                      <p className="text-slate-500 dark:text-slate-400">No upcoming period end dates recorded.</p>
                    ) : (
                      engagementMetrics.upcoming.map((engagement) => (
                        <div key={engagement.id} className="rounded-lg auditrus-panel px-3 py-2 dark:border-slate-700">
                          <p className="font-medium text-slate-900 dark:text-slate-100">{engagement.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Period end {new Date(engagement.period_end).toLocaleDateString()} • Status {engagement.status}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-2xl auditrus-panel bg-white p-6 dark:border-slate-800 dark:bg-slate-800">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Utilization insights</h2>
                    <FileBarChart className="h-5 w-5 text-slate-400" />
                  </div>
                  <div className="mt-4 space-y-2 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center justify-between">
                      <span>Average hours per workpaper</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{workpaperMetrics.averageHours.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Workpapers drafted</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{workpaperMetrics.statusCounts.draft}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Workpapers approved</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{workpaperMetrics.statusCounts.approved}</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
