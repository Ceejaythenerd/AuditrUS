import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import {
  Users,
  UserPlus,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Search,
  Mail,
  Loader2,
  Circle,
  UserMinus,
  Trash2,
} from 'lucide-react';

interface TeamMember {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
  is_active: boolean | null;
  created_at: string | null;
  updated_at: string | null;
}

export function TeamManagementView() {
  const { profile } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [success, setSuccess] = useState('');
  const [actingMemberId, setActingMemberId] = useState<string | null>(null);

  const canManageMembers = useMemo(() => {
    const viewerRole = profile?.role?.toLowerCase();
    return viewerRole === 'admin' || viewerRole === 'manager';
  }, [profile?.role]);

  const viewerRole = profile?.role?.toLowerCase() ?? '';

  useEffect(() => {
    if (profile?.firm_id) {
      void fetchMembers();
    }
  }, [profile?.firm_id]);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(''), 4000);
    return () => window.clearTimeout(timer);
  }, [success]);

  const fetchMembers = async () => {
    if (!profile?.firm_id) return;

    setLoading(true);
    setError('');

    const { data, error: fetchError } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, is_active, created_at, updated_at')
      .eq('firm_id', profile.firm_id)
      .order('full_name');

    if (fetchError) {
      setError(fetchError.message);
      setMembers([]);
    } else {
      setMembers(data ?? []);
    }

    setLoading(false);
  };

  const visibleMembers = useMemo(() => {
    if (viewerRole === 'admin') {
      return members;
    }
    return members.filter((member) => (member.role ?? '').toLowerCase() !== 'admin');
  }, [members, viewerRole]);

  const summary = useMemo(() => {
    const total = visibleMembers.length;
    const active = visibleMembers.filter((member) => member.is_active).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [visibleMembers]);

  const filteredMembers = useMemo(() => {
    if (!search.trim()) return visibleMembers;
    const query = search.toLowerCase();
    return visibleMembers.filter((member) => {
      const nameMatch = member.full_name?.toLowerCase().includes(query);
      const emailMatch = member.email?.toLowerCase().includes(query);
      const roleMatch = member.role?.toLowerCase().includes(query);
      return Boolean(nameMatch || emailMatch || roleMatch);
    });
  }, [visibleMembers, search]);

  const renderStatus = (member: TeamMember) => {
    const isActive = member.is_active ?? false;
    return (
      <span
        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
          isActive
            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200'
            : 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-200'
        }`}
      >
        <Circle className={`h-2 w-2 ${isActive ? 'fill-emerald-500 text-emerald-500' : 'fill-amber-500 text-amber-500'}`} />
        {isActive ? 'Active' : 'Inactive'}
      </span>
    );
  };

  const formatDate = (value: string | null | undefined) => {
    if (!value) return '—';
    try {
      return new Date(value).toLocaleDateString();
    } catch (err) {
      console.error('Unable to format date', err);
      return '—';
    }
  };

  const handleToggleActive = async (member: TeamMember) => {
    if (!canManageMembers) return;

    const isTargetAdmin = (member.role ?? '').toLowerCase() === 'admin';
    if (isTargetAdmin && viewerRole !== 'admin') {
      setError('Only administrators can modify other administrators.');
      return;
    }

    if (member.id === profile?.id) {
      setError('You cannot change your own active status here.');
      return;
    }

    const nextStatus = !(member.is_active ?? false);
    setActingMemberId(member.id);
    setError('');
    setSuccess('');

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ is_active: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', member.id);

    if (updateError) {
      setError(updateError.message || 'Unable to update member status.');
    } else {
      setMembers((current) =>
        current.map((existing) =>
          existing.id === member.id
            ? { ...existing, is_active: nextStatus, updated_at: new Date().toISOString() }
            : existing,
        ),
      );
      setSuccess(nextStatus ? 'Member reactivated successfully.' : 'Member deactivated successfully.');
    }

    setActingMemberId(null);
  };

  const handleDeleteMember = async (member: TeamMember) => {
    if (!canManageMembers) return;

    const isTargetAdmin = (member.role ?? '').toLowerCase() === 'admin';
    if (isTargetAdmin && viewerRole !== 'admin') {
      setError('Only administrators can delete other administrators.');
      return;
    }

    if (member.id === profile?.id) {
      setError('You cannot delete your own account.');
      return;
    }

    const confirmed = window.confirm(
      `This will permanently remove ${member.full_name ?? 'this member'} from your firm. Continue?`,
    );
    if (!confirmed) return;

    setActingMemberId(member.id);
    setError('');
    setSuccess('');

    const { error: deleteError } = await supabase.from('profiles').delete().eq('id', member.id);

    if (deleteError) {
      setError(deleteError.message || 'Unable to delete member.');
    } else {
      setMembers((current) => current.filter((existing) => existing.id !== member.id));
      setSuccess('Member deleted successfully.');
    }

    setActingMemberId(null);
  };

  return (
    <div className="min-h-full bg-slate-100 p-6 dark:bg-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-col gap-4 rounded-2xl border auditrus-panel bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-800 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-wide text-slate-500 dark:text-slate-400">Team Management Portal</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">Firm team members</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              View and manage everyone in your auditing firm. Invite teammates and keep roles up to date.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => window.open('mailto:admin@auditrus.com?subject=Team%20invitation', '_blank')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <UserPlus className="h-4 w-4" />
              Invite teammate
            </button>
            <button
              type="button"
              onClick={() => void fetchMembers()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              disabled={loading}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Refresh
            </button>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border auditrus-panel bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Total members</p>
            <div className="mt-2 flex items-end gap-2">
              <span className="text-3xl font-bold text-slate-900 dark:text-slate-100">{summary.total}</span>
              <Users className="h-5 w-5 text-slate-400" />
            </div>
          </div>
          <div className="rounded-2xl border auditrus-panel bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Active</p>
            <div className="mt-2 flex items-end gap-2">
              <span className="text-3xl font-bold text-emerald-600 dark:text-emerald-300">{summary.active}</span>
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
            </div>
          </div>
          <div className="rounded-2xl border auditrus-panel bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Inactive</p>
            <div className="mt-2 flex items-end gap-2">
              <span className="text-3xl font-bold text-amber-600 dark:text-amber-300">{summary.inactive}</span>
              <AlertTriangle className="h-5 w-5 text-amber-400" />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border auditrus-panel bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-800">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, email, or role"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
              />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Showing {filteredMembers.length} of {members.length} team members
            </p>
          </div>

          {success && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border auditrus-panel-strong bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200">
              <ShieldCheck className="mt-0.5 h-5 w-5" />
              <span>{success}</span>
            </div>
          )}

          <div className="mt-6 overflow-hidden rounded-2xl border auditrus-panel dark:border-slate-700">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700">
              <thead className="bg-slate-50 dark:bg-slate-900/60">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Member
                  </th>
                  <th scope="col" className="px-6 py-3 text-left font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Role
                  </th>
                  <th scope="col" className="px-6 py-3 text-left font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Joined
                  </th>
                  <th scope="col" className="px-6 py-3 text-left font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Last active
                  </th>
                  <th scope="col" className="px-6 py-3 text-left font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900/30">
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                      <div className="inline-flex items-center gap-3">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Fetching team members…
                      </div>
                    </td>
                  </tr>
                )}

                {!loading && filteredMembers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                      No team members match your search.
                    </td>
                  </tr>
                )}

                {!loading &&
                  filteredMembers.map((member) => (
                    <tr key={member.id}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-base font-semibold text-white">
                            {member.full_name ? member.full_name.charAt(0) : 'U'}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900 dark:text-slate-100">{member.full_name ?? 'Unnamed member'}</p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{member.email ?? 'No email provided'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-300 capitalize">{member.role ?? '—'}</td>
                      <td className="px-6 py-4">{renderStatus(member)}</td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-300">{formatDate(member.created_at)}</td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-300">{formatDate(member.updated_at)}</td>
                      <td className="px-6 py-4">
                        {canManageMembers ? (
                          (() => {
                            const isSelf = member.id === profile?.id;
                            const isTargetAdmin = (member.role ?? '').toLowerCase() === 'admin';
                            const canModifyTarget = (!isTargetAdmin || viewerRole === 'admin') && !isSelf;
                            const canDeleteTarget = canModifyTarget && (viewerRole === 'admin' || viewerRole === 'manager') && (!isTargetAdmin || viewerRole === 'admin');
                            const isBusy = actingMemberId === member.id;

                            if (!canModifyTarget) {
                              return <span className="text-slate-400">—</span>;
                            }

                            return (
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleActive(member)}
                                  disabled={isBusy}
                                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-60 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                  {isBusy ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <UserMinus className="h-3.5 w-3.5" />
                                  )}
                                  {member.is_active ? 'Deactivate' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteMember(member)}
                                  disabled={isBusy || !canDeleteTarget}
                                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:opacity-60 dark:border-red-500/40 dark:text-red-300 dark:hover:bg-red-500/10"
                                >
                                  {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                  Delete
                                </button>
                              </div>
                            );
                          })()
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {error && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border auditrus-panel-strong bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
              <AlertTriangle className="mt-0.5 h-5 w-5" />
              <span>{error}</span>
            </div>
          )}

          {!profile?.firm_id && !loading && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border auditrus-panel-strong bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-5 w-5" />
              <span>
                Your user record is not linked to an auditing firm. Assign a firm in the profile settings to enable team management
                features.
              </span>
            </div>
          )}
        </section>

        <footer className="rounded-2xl border auditrus-panel bg-white p-6 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>If you need to adjust permissions or deactivate a member, contact your firm administrator.</p>
            <a
              href="mailto:admin@auditrus.com"
              className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 dark:text-blue-300 dark:hover:text-blue-200"
            >
              <Mail className="h-4 w-4" />
              admin@auditrus.com
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
