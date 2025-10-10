import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import {
  UserRound,
  BadgeCheck,
  ShieldCheck,
  Mail,
  Building2,
  ArrowUpRight,
  Loader2,
  AlertCircle,
  CheckCircle,
  ImageIcon,
  FileSignature,
  Save,
  Globe2,
  Phone,
  MapPin,
  CalendarClock,
} from 'lucide-react';

const roleOptions = [
  { value: 'admin', label: 'Administrator' },
  { value: 'partner', label: 'Partner' },
  { value: 'manager', label: 'Manager' },
  { value: 'senior', label: 'Senior Associate' },
  { value: 'staff', label: 'Staff' },
];

type FirmDetails = {
  name: string;
  settings?: {
    industry?: string;
    team_size?: string;
    fiscal_year_end?: string;
    timezone?: string;
    phone_number?: string;
    website?: string;
    headquarters?: {
      city?: string;
      country?: string;
    };
  };
};

export function ProfileView() {
  const { profile, refreshProfile } = useAuth();
  const [formState, setFormState] = useState({
    full_name: '',
    role: 'staff',
    avatar_url: '',
    signature_url: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [firmDetails, setFirmDetails] = useState<FirmDetails | null>(null);
  const [loadingFirm, setLoadingFirm] = useState(false);

  useEffect(() => {
    if (profile) {
      setFormState({
        full_name: profile.full_name ?? '',
        role: profile.role ?? 'staff',
        avatar_url: profile.avatar_url ?? '',
        signature_url: profile.signature_url ?? '',
      });
    }
  }, [profile]);

  useEffect(() => {
    if (!profile?.firm_id) {
      setFirmDetails(null);
      setLoadingFirm(false);
      return;
    }

    let isMounted = true;
    setLoadingFirm(true);

    const loadFirm = async () => {
      const { data, error: firmError } = await supabase
        .from('firms')
        .select('name, settings')
        .eq('id', profile.firm_id)
        .single();

      if (!isMounted) return;

      if (firmError) {
        console.warn('Unable to load firm metadata', firmError);
        setFirmDetails(null);
      } else if (data) {
        setFirmDetails({
          name: data.name ?? 'Firm workspace',
          settings: data.settings ?? {},
        });
      } else {
        setFirmDetails(null);
      }

      setLoadingFirm(false);
    };

    loadFirm();

    return () => {
      isMounted = false;
    };
  }, [profile?.firm_id]);

  const initials = useMemo(() => {
    if (!profile?.full_name) return 'U';
    const parts = profile.full_name.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
  }, [profile?.full_name]);

  const handleChange = (field: 'full_name' | 'role' | 'avatar_url' | 'signature_url') =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = event.target.value;
      setFormState((prev) => ({ ...prev, [field]: value }));
    };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile?.id) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: formState.full_name,
          role: formState.role,
          avatar_url: formState.avatar_url.trim() || null,
          signature_url: formState.signature_url.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id);

      if (updateError) {
        setError(updateError.message);
      } else {
        setSuccess('Profile updated successfully.');
        await refreshProfile();
        setTimeout(() => setSuccess(''), 4000);
      }
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="p-8 bg-slate-100 dark:bg-slate-900 min-h-full flex items-center justify-center dark:text-slate-100">
        <div className="rounded-xl border auditrus-panel bg-white px-6 py-8 text-center shadow-md dark:border-slate-800 dark:bg-slate-800">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
          <h2 className="text-lg font-semibold">Profile unavailable</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            We could not load your user profile. Please refresh the page or sign in again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-slate-100 dark:bg-slate-900 min-h-full">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-6 rounded-2xl border auditrus-panel bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-800 dark:text-slate-100 lg:flex-row lg:items-center">
          <div className="relative h-24 w-24 overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-3xl font-semibold text-white">
            {formState.avatar_url ? (
              <img
                src={formState.avatar_url}
                alt={profile.full_name ?? 'Profile avatar'}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center">{initials}</span>
            )}
          </div>
          <div className="flex-1">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm uppercase tracking-wide text-slate-500 dark:text-slate-400">User Profile</p>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">{profile.full_name}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-700/60">
                    <UserRound className="h-4 w-4" />
                    {profile.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : 'Unassigned'}
                  </span>
                  {profile.firm_id && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-blue-700 dark:bg-blue-500/20 dark:text-blue-200">
                      <Building2 className="h-4 w-4" />
                      Firm member
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
                    <BadgeCheck className="h-4 w-4" />
                    Active
                  </span>
                </div>
              </div>
              <a
                href="mailto:support@auditrus.com"
                className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-300 dark:hover:text-blue-200"
              >
                Need help? Contact support
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-xl border auditrus-panel-strong bg-red-50 px-4 py-3 text-sm text-red-700 shadow-sm dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
            <AlertCircle className="mt-0.5 h-5 w-5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-xl border auditrus-panel-strong bg-emerald-50 px-4 py-3 text-sm text-emerald-700 shadow-sm dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200">
            <CheckCircle className="mt-0.5 h-5 w-5" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-2xl border auditrus-panel bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-800">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Personal information</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Update your basic identification details that appear across the platform.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Full name
                  <input
                    type="text"
                    value={formState.full_name}
                    onChange={handleChange('full_name')}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Role
                  <select
                    value={formState.role}
                    onChange={handleChange('role')}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                  >
                    {roleOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Email address
                  <input
                    type="email"
                    value={profile.email ?? ''}
                    readOnly
                    className="mt-1 w-full cursor-not-allowed rounded-lg border auditrus-panel bg-slate-50 px-3 py-2 text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Avatar URL
                    <div className="mt-1 flex items-center gap-2 rounded-lg border auditrus-panel bg-white px-3 py-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200 dark:border-slate-600 dark:bg-slate-900 dark:focus-within:border-blue-400 dark:focus-within:ring-blue-500/30">
                      <ImageIcon className="h-4 w-4 text-slate-400" />
                      <input
                        type="url"
                        value={formState.avatar_url}
                        onChange={handleChange('avatar_url')}
                        placeholder="https://"
                        className="w-full bg-transparent text-slate-900 focus:outline-none dark:text-slate-100"
                      />
                    </div>
                  </label>

                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Signature URL
                    <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200 dark:border-slate-600 dark:bg-slate-900 dark:focus-within:border-blue-400 dark:focus-within:ring-blue-500/30">
                      <FileSignature className="h-4 w-4 text-slate-400" />
                      <input
                        type="url"
                        value={formState.signature_url}
                        onChange={handleChange('signature_url')}
                        placeholder="https://"
                        className="w-full bg-transparent text-slate-900 focus:outline-none dark:text-slate-100"
                      />
                    </div>
                  </label>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border auditrus-panel bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-800">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Account metadata</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Reference details associated with your AuditrUS account.
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                  <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">User ID</p>
                  <p className="mt-1 font-mono text-sm text-slate-700 dark:text-slate-200">{profile.id}</p>
                </div>
                <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                  <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Member since</p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                    {profile.created_at ? new Date(profile.created_at).toLocaleDateString() : 'Unknown'}
                  </p>
                </div>
                <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                  <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Firm</p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{profile.firm_id ?? 'Not assigned'}</p>
                </div>
                <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                  <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Status</p>
                  <p className="mt-1 inline-flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-300">
                    <ShieldCheck className="h-4 w-4" />
                    {profile.is_active ? 'Active' : 'Inactive'}
                  </p>
                </div>
              </div>

              {loadingFirm && (
                <div className="flex items-center gap-3 rounded-xl border auditrus-panel bg-slate-50 p-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                  <Loader2 className="h-4 w-4 animate-spin" /> Syncing firm snapshot...
                </div>
              )}

              {firmDetails && !loadingFirm && (
                <div className="mt-6 space-y-4">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Firm snapshot</h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                      <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Firm name</p>
                      <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">{firmDetails.name}</p>
                    </div>
                    <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                      <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Industry focus</p>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{firmDetails.settings?.industry || 'Not set'}</p>
                    </div>
                    <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                      <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Team size</p>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{firmDetails.settings?.team_size || 'Not set'}</p>
                    </div>
                    <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                      <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Fiscal year end</p>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{firmDetails.settings?.fiscal_year_end || 'Not set'}</p>
                    </div>
                    <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                      <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Primary timezone</p>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{firmDetails.settings?.timezone || 'Not set'}</p>
                    </div>
                    <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                      <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Headquarters</p>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                        {firmDetails.settings?.headquarters?.city || firmDetails.settings?.headquarters?.country
                          ? `${firmDetails.settings?.headquarters?.city ?? ''}${firmDetails.settings?.headquarters?.city && firmDetails.settings?.headquarters?.country ? ', ' : ''}${firmDetails.settings?.headquarters?.country ?? ''}`
                          : 'Not set'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-2xl border auditrus-panel bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-800">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Contact</h3>
              <div className="mt-4 space-y-4 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span>{profile.email}</span>
                </div>
                {loadingFirm ? (
                  <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading firm details...
                  </div>
                ) : firmDetails ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <Building2 className="h-4 w-4 text-slate-400" />
                      <span>{firmDetails.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      <span>
                        {firmDetails.settings?.headquarters?.city || firmDetails.settings?.headquarters?.country
                          ? `${firmDetails.settings?.headquarters?.city ?? ''}${firmDetails.settings?.headquarters?.city && firmDetails.settings?.headquarters?.country ? ', ' : ''}${firmDetails.settings?.headquarters?.country ?? ''}`
                          : 'HQ not set'}
                      </span>
                    </div>
                    {firmDetails.settings?.phone_number && (
                      <div className="flex items-center gap-3">
                        <Phone className="h-4 w-4 text-slate-400" />
                        <span>{firmDetails.settings.phone_number}</span>
                      </div>
                    )}
                    {firmDetails.settings?.website && (
                      <div className="flex items-center gap-3">
                        <Globe2 className="h-4 w-4 text-slate-400" />
                        <a
                          href={firmDetails.settings.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline dark:text-blue-300"
                        >
                          {firmDetails.settings.website}
                        </a>
                      </div>
                    )}
                    {firmDetails.settings?.fiscal_year_end && (
                      <div className="flex items-center gap-3">
                        <CalendarClock className="h-4 w-4 text-slate-400" />
                        <span>FY ends {firmDetails.settings.fiscal_year_end}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <Building2 className="h-4 w-4 text-slate-400" />
                    <span>{profile.firm_id ? 'Firm member' : 'No firm assigned'}</span>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-2xl border auditrus-panel bg-white p-6 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200">
              <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-4 w-4" /> Security note
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Keep your profile information up to date to ensure that engagement assignments and notifications reach the
                right teammates. Role changes may affect permissions across the platform.
              </p>
            </section>
          </aside>

          <div className="lg:col-span-3 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={saving}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving' : 'Save changes'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
