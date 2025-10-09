import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, Clock, Calendar, TrendingUp } from 'lucide-react';
import { logActivity } from '../../lib/activities';

type TimeEntry = {
  id: string;
  firm_id: string;
  profile_id: string;
  engagement_id: string | null;
  entry_date: string;
  hours: number;
  description: string | null;
  is_billable: boolean;
  engagements?: { name: string; clients?: { name: string } | null } | null;
  profiles?: { full_name: string } | null;
};

type Engagement = {
  id: string;
  name: string;
  clients?: { name: string } | null;
};

export function TimeTrackingView() {
  const { profile } = useAuth();
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [weekStats, setWeekStats] = useState({ hours: 0, billable: 0 });

  useEffect(() => {
    if (profile?.firm_id) {
      fetchTimeEntries();
    }
  }, [profile]);

  const fetchTimeEntries = async () => {
    if (!profile?.firm_id) return;

    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const [entriesResult, statsResult] = await Promise.all([
      supabase
        .from('time_entries')
        .select(`
          *,
          engagements:engagement_id (name, clients:client_id (name)),
          profiles:profile_id (full_name)
        `)
        .eq('firm_id', profile.firm_id)
        .order('entry_date', { ascending: false })
        .limit(50),

      supabase
        .from('time_entries')
        .select('hours, is_billable')
        .eq('profile_id', profile.id)
        .gte('entry_date', startOfWeek.toISOString().split('T')[0]),
    ]);

    if (entriesResult.data) {
      setTimeEntries(entriesResult.data);
    }

    if (statsResult.data) {
      const totalHours = statsResult.data.reduce((sum, entry) => sum + Number(entry.hours), 0);
      const billableHours = statsResult.data
        .filter((e) => e.is_billable)
        .reduce((sum, entry) => sum + Number(entry.hours), 0);
      setWeekStats({ hours: totalHours, billable: billableHours });
    }

    setLoading(false);
  };

  return (
    <div className="p-8 bg-slate-100 dark:bg-slate-900 dark:text-slate-100 min-h-full">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-slate-100">Time Tracking</h1>
          <p className="text-gray-600 mt-2 dark:text-slate-300">Track billable and non-billable hours</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors dark:bg-blue-500 dark:hover:bg-blue-600"
        >
          <Plus className="h-5 w-5" />
          Log Time
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6 dark:bg-slate-800 dark:shadow-slate-900/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-blue-100 h-10 w-10 rounded-lg flex items-center justify-center dark:bg-blue-500/20">
              <Clock className="h-5 w-5 text-blue-600 dark:text-blue-300" />
            </div>
            <span className="text-sm font-medium text-gray-600 dark:text-slate-300">This Week</span>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-slate-100">{weekStats.hours.toFixed(1)}h</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6 dark:bg-slate-800 dark:shadow-slate-900/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-green-100 h-10 w-10 rounded-lg flex items-center justify-center dark:bg-emerald-500/20">
              <TrendingUp className="h-5 w-5 text-green-600 dark:text-emerald-300" />
            </div>
            <span className="text-sm font-medium text-gray-600 dark:text-slate-300">Billable</span>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-slate-100">{weekStats.billable.toFixed(1)}h</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6 dark:bg-slate-800 dark:shadow-slate-900/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-amber-100 h-10 w-10 rounded-lg flex items-center justify-center dark:bg-amber-500/20">
              <Calendar className="h-5 w-5 text-amber-600 dark:text-amber-200" />
            </div>
            <span className="text-sm font-medium text-gray-600 dark:text-slate-300">Utilization</span>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-slate-100">
            {weekStats.hours > 0 ? Math.round((weekStats.billable / weekStats.hours) * 100) : 0}%
          </p>
        </div>
      </div>

      {showForm && (
        <TimeEntryForm
          firmId={profile?.firm_id!}
          profileId={profile?.id!}
          onClose={() => setShowForm(false)}
          onSuccess={() => {
            setShowForm(false);
            fetchTimeEntries();
          }}
        />
      )}

      {loading ? (
        <div className="bg-white rounded-lg shadow dark:bg-slate-800 dark:shadow-slate-900/50">
          <div className="p-6 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse flex gap-4">
                <div className="h-12 w-12 bg-gray-200 rounded dark:bg-slate-700"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4 dark:bg-slate-700"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2 dark:bg-slate-700"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden dark:bg-slate-800 dark:text-slate-100">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
            <thead className="bg-gray-50 dark:bg-slate-800/80">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase dark:text-slate-400">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase dark:text-slate-400">Engagement</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase dark:text-slate-400">Team Member</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase dark:text-slate-400">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase dark:text-slate-400">Hours</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase dark:text-slate-400">Type</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200 dark:bg-slate-800 dark:divide-slate-700">
              {timeEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/60">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-slate-100">
                    {new Date(entry.entry_date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 dark:text-slate-100">
                    {typeof entry.engagements === 'object' && entry.engagements?.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-slate-100">
                    {typeof entry.profiles === 'object' && entry.profiles?.full_name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 dark:text-slate-300">{entry.description || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-slate-100">
                    {Number(entry.hours).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        entry.is_billable
                          ? 'bg-green-100 text-green-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'bg-gray-100 text-gray-800 dark:bg-slate-700/60 dark:text-slate-200'
                      }`}
                    >
                      {entry.is_billable ? 'Billable' : 'Non-billable'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface TimeEntryFormProps {
  firmId: string;
  profileId: string;
  onClose: () => void;
  onSuccess: () => void;
}

function TimeEntryForm({ firmId, profileId, onClose, onSuccess }: TimeEntryFormProps) {
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [selectedEngagement, setSelectedEngagement] = useState('');
  const [hours, setHours] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [isBillable, setIsBillable] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchEngagements();
  }, []);

  const fetchEngagements = async () => {
    const { data } = await supabase
      .from('engagements')
      .select('*, clients:client_id (name)')
      .eq('firm_id', firmId)
      .neq('status', 'complete')
      .order('name');

    setEngagements(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error: insertError } = await supabase
      .from('time_entries')
      .insert({
        firm_id: firmId,
        profile_id: profileId,
        engagement_id: selectedEngagement,
        hours: parseFloat(hours),
        entry_date: date,
        description,
        is_billable: isBillable,
      })
      .select()
      .single();

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
    } else {
      const engagement = engagements.find((e) => e.id === selectedEngagement);
      await logActivity({
        firmId,
        profileId,
        actionType: 'time_entry_added',
        entityType: 'time_entry',
        entityId: data.id,
        entityName: engagement?.name || 'Unknown',
        metadata: { hours: parseFloat(hours) },
      });
      onSuccess();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md dark:bg-slate-800 dark:text-slate-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4 dark:text-slate-100">Log Time Entry</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded dark:bg-red-500/10 dark:border-red-500/40 dark:text-red-200">{error}</div>
          )}

          <div>
            <label htmlFor="engagement" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Engagement *
            </label>
            <select
              id="engagement"
              value={selectedEngagement}
              onChange={(e) => setSelectedEngagement(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">Select engagement</option>
              {engagements.map((eng) => (
                <option key={eng.id} value={eng.id}>
                  {eng.name} {typeof eng.clients === 'object' && eng.clients?.name && `(${eng.clients.name})`}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
                Date *
              </label>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus-border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="hours" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
                Hours *
              </label>
              <input
                id="hours"
                type="number"
                step="0.25"
                min="0.25"
                max="24"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              placeholder="What did you work on?"
            />
          </div>

          <div className="flex items-center gap-2 dark:text-slate-200">
            <input
              id="billable"
              type="checkbox"
              checked={isBillable}
              onChange={(e) => setIsBillable(e.target.checked)}
              className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500 dark:focus:ring-emerald-500"
            />
            <label htmlFor="billable" className="text-sm text-gray-700">
              Billable time
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Log Time'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
