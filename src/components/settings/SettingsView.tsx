import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import {
  SlidersHorizontal,
  Building2,
  Shield,
  Bell,
  Database,
  Save,
  Mail,
  CalendarClock,
  Loader2,
} from 'lucide-react';

const PREFERENCES_KEY = 'auditrus.preferences';
const NOTIFICATIONS_KEY = 'auditrus.notificationPrefs';

type Preferences = {
  defaultLandingView: 'dashboard' | 'clients' | 'engagements' | 'workpapers' | 'reports';
  autoSaveDrafts: boolean;
  rememberFilters: boolean;
  surfaceDeadlines: boolean;
};

type NotificationPrefs = {
  emailSummary: boolean;
  workpaperComments: boolean;
  deadlineAlerts: boolean;
  weeklyDigest: boolean;
};

type FirmSettings = {
  industry: string;
  team_size: string;
  fiscal_year_end: string;
  timezone: string;
  phone_number: string;
  website: string;
  headquarters: {
    city: string;
    country: string;
  };
};

type FirmFormState = {
  name: string;
  slug: string;
  settings: FirmSettings;
};

const createEmptyFirmSettings = (): FirmSettings => ({
  industry: '',
  team_size: '',
  fiscal_year_end: '',
  timezone: '',
  phone_number: '',
  website: '',
  headquarters: {
    city: '',
    country: '',
  },
});

const createEmptyFirmForm = (): FirmFormState => ({
  name: '',
  slug: '',
  settings: createEmptyFirmSettings(),
});

export function SettingsView() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [preferences, setPreferences] = useState<Preferences>({
    defaultLandingView: 'dashboard',
    autoSaveDrafts: true,
    rememberFilters: true,
    surfaceDeadlines: true,
  });
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>({
    emailSummary: true,
    workpaperComments: true,
    deadlineAlerts: true,
    weeklyDigest: false,
  });
  const [passwordData, setPasswordData] = useState({ newPassword: '', confirmPassword: '' });
  const [firmData, setFirmData] = useState<FirmFormState>(createEmptyFirmForm());
  const [loadingFirm, setLoadingFirm] = useState(false);
  const [savingFirm, setSavingFirm] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const storedPreferences = window.localStorage.getItem(PREFERENCES_KEY);
      if (storedPreferences) {
        setPreferences((current) => ({ ...current, ...JSON.parse(storedPreferences) }));
      }
    } catch (parseError) {
      console.warn('Unable to parse stored preferences', parseError);
    }

    try {
      const storedNotifications = window.localStorage.getItem(NOTIFICATIONS_KEY);
      if (storedNotifications) {
        setNotificationPrefs((current) => ({ ...current, ...JSON.parse(storedNotifications) }));
      }
    } catch (parseError) {
      console.warn('Unable to parse notification preferences', parseError);
    }
  }, []);

  useEffect(() => {
    if (profile?.firm_id) {
      fetchFirmData(profile.firm_id);
    }
  }, [profile?.firm_id]);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(''), 3500);
    return () => clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(''), 4000);
    return () => clearTimeout(timer);
  }, [error]);

  const isFirmLeader = profile?.role === 'partner' || profile?.role === 'admin';

  const fetchFirmData = async (firmId: string) => {
    setLoadingFirm(true);
    const { data, error: firmError } = await supabase
      .from('firms')
      .select('name, slug, settings')
      .eq('id', firmId)
      .single();

    if (firmError) {
      console.warn('Unable to fetch firm record', firmError);
      setLoadingFirm(false);
      return;
    }

    if (data) {
      setFirmData({
        name: data.name ?? '',
        slug: data.slug ?? '',
        settings: {
          ...createEmptyFirmSettings(),
          ...(data.settings ?? {}),
          headquarters: {
            ...createEmptyFirmSettings().headquarters,
            ...(data.settings?.headquarters ?? {}),
          },
        },
      });
    }
    setLoadingFirm(false);
  };

  const updateFirmSettings = <K extends keyof FirmSettings>(key: K, value: string) => {
    setFirmData((current) => ({
      ...current,
      settings: {
        ...current.settings,
        [key]: value,
      },
    }));
  };

  const updateHeadquarters = (key: 'city' | 'country', value: string) => {
    setFirmData((current) => ({
      ...current,
      settings: {
        ...current.settings,
        headquarters: {
          ...current.settings.headquarters,
          [key]: value,
        },
      },
    }));
  };

  const handleFirmSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile?.firm_id) return;

    setSavingFirm(true);
    setError('');
    setSuccess('');

    const payload = {
      name: firmData.name.trim(),
      slug: firmData.slug.trim(),
      settings: {
        ...firmData.settings,
        industry: firmData.settings.industry.trim(),
        team_size: firmData.settings.team_size.trim(),
        fiscal_year_end: firmData.settings.fiscal_year_end.trim(),
        timezone: firmData.settings.timezone.trim(),
        phone_number: firmData.settings.phone_number.trim(),
        website: firmData.settings.website.trim(),
        headquarters: {
          city: firmData.settings.headquarters.city.trim(),
          country: firmData.settings.headquarters.country.trim(),
        },
      },
    };

    const { error: firmUpdateError } = await supabase.from('firms').update(payload).eq('id', profile.firm_id);

    if (firmUpdateError) {
      setError(firmUpdateError.message);
    } else {
      setSuccess('Firm settings updated successfully.');
    }

    setSavingFirm(false);
  };

  const handlePreferencesSave = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingPreferences(true);
    setError('');
    setSuccess('');

    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
      }
      setSuccess('Preferences updated successfully.');
    } catch (storageError) {
      setError('We could not save your preferences locally.');
    } finally {
      setSavingPreferences(false);
    }
  };

  const handleNotificationSave = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingNotifications(true);
    setError('');
    setSuccess('');

    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notificationPrefs));
      }
      setSuccess('Notification preferences saved.');
    } catch (storageError) {
      setError('We could not save your notification preferences.');
    } finally {
      setSavingNotifications(false);
    }
  };

  const handlePasswordChange = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingPassword(true);
    setError('');
    setSuccess('');

    if (!passwordData.newPassword || !passwordData.confirmPassword) {
      setError('Please complete both password fields.');
      setSavingPassword(false);
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('Passwords do not match.');
      setSavingPassword(false);
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      setSavingPassword(false);
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: passwordData.newPassword,
    });

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess('Password updated successfully.');
      setPasswordData({ newPassword: '', confirmPassword: '' });
    }

    setSavingPassword(false);
  };

  const togglePreference = (key: keyof Preferences) => {
    setPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  const toggleNotificationPref = (key: keyof NotificationPrefs) => {
    setNotificationPrefs((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  const tabs = [
    { id: 'general', name: 'App Preferences', icon: SlidersHorizontal },
    { id: 'firm', name: 'Firm & Branding', icon: Building2 },
    { id: 'security', name: 'Security', icon: Shield },
    { id: 'notifications', name: 'Notifications', icon: Bell },
    { id: 'compliance', name: 'Data & Compliance', icon: Database },
  ];

  return (
    <div className="min-h-full bg-slate-100 p-8 dark:bg-slate-900 dark:text-slate-100">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-slate-100">Settings</h1>
        <p className="mt-2 text-gray-600 dark:text-slate-300">Configure how AuditrUS behaves for your workspace.</p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-medium dark:bg-blue-500/20 dark:text-blue-200'
                      : 'text-gray-700 hover:bg-gray-50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{tab.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="lg:col-span-3">
          <div className="rounded-xl bg-white shadow dark:bg-slate-800 dark:shadow-slate-900/40">
            {activeTab === 'general' && (
              <div className="space-y-6 p-6">
                <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100">App Preferences</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Tailor the default experience when you sign in.</p>
                  </div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">
                    <p>Signed in as</p>
                    <p className="font-medium text-slate-700 dark:text-slate-200">{profile?.full_name}</p>
                    <p className="text-xs">{profile?.email}</p>
                  </div>
                </header>

                <form onSubmit={handlePreferencesSave} className="space-y-6">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Default landing view
                    </label>
                    <select
                      value={preferences.defaultLandingView}
                      onChange={(event) =>
                        setPreferences((current) => ({
                          ...current,
                          defaultLandingView: event.target.value as Preferences['defaultLandingView'],
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                    >
                      <option value="dashboard">Dashboard overview</option>
                      <option value="clients">Clients</option>
                      <option value="engagements">Engagements</option>
                      <option value="workpapers">Workpapers</option>
                      <option value="reports">Reports & analytics</option>
                    </select>
                  </div>

                  <section className="space-y-4">
                    <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/40">
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Auto-save engagement drafts</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Automatically preserve unfinished workpapers and notes.</p>
                      </div>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={preferences.autoSaveDrafts}
                          onChange={() => togglePreference('autoSaveDrafts')}
                        />
                        <div className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-blue-600 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/40">
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Remember last filters</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Reapply filters the next time you visit a view.</p>
                      </div>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={preferences.rememberFilters}
                          onChange={() => togglePreference('rememberFilters')}
                        />
                        <div className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-blue-600 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/40">
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Surface upcoming deadlines</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Highlight the next five key milestones on your dashboard.</p>
                      </div>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={preferences.surfaceDeadlines}
                          onChange={() => togglePreference('surfaceDeadlines')}
                        />
                        <div className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-blue-600 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
                      </label>
                    </div>
                  </section>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingPreferences}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {savingPreferences ? 'Saving...' : 'Save preferences'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'firm' && (
              <div className="space-y-6 p-6">
                <header className="space-y-2">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Firm & Branding</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Keep these records current so your team and clients see the right context across AuditrUS.
                  </p>
                </header>

                {loadingFirm ? (
                  <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-white py-16 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300">
                    <Loader2 className="mr-3 h-5 w-5 animate-spin" /> Loading firm profile...
                  </div>
                ) : (
                  <form onSubmit={handleFirmSave} className="space-y-8">
                    <section className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Firm name
                        <input
                          type="text"
                          value={firmData.name}
                          onChange={(event) => setFirmData((current) => ({ ...current, name: event.target.value }))}
                          disabled={!isFirmLeader || savingFirm}
                          required
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Workspace slug
                        <input
                          type="text"
                          value={firmData.slug}
                          readOnly
                          className="mt-1 w-full cursor-not-allowed rounded-lg border auditrus-panel bg-slate-50 px-3 py-2 text-sm font-mono text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400"
                        />
                        <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                          Used for URLs and integrations. Contact support to request a change.
                        </span>
                      </label>
                    </section>

                    <section className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Industry focus
                        <input
                          type="text"
                          value={firmData.settings.industry}
                          onChange={(event) => updateFirmSettings('industry', event.target.value)}
                          disabled={!isFirmLeader || savingFirm}
                          required
                          placeholder="Public company audits"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Team size
                        <input
                          type="number"
                          min={1}
                          value={firmData.settings.team_size}
                          onChange={(event) => updateFirmSettings('team_size', event.target.value)}
                          disabled={!isFirmLeader || savingFirm}
                          required
                          placeholder="25"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Fiscal year end
                        <input
                          type="text"
                          value={firmData.settings.fiscal_year_end}
                          onChange={(event) => updateFirmSettings('fiscal_year_end', event.target.value)}
                          disabled={!isFirmLeader || savingFirm}
                          required
                          placeholder="December 31"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Primary timezone
                        <input
                          type="text"
                          value={firmData.settings.timezone}
                          onChange={(event) => updateFirmSettings('timezone', event.target.value)}
                          disabled={!isFirmLeader || savingFirm}
                          required
                          placeholder="America/New_York"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                        />
                      </label>
                    </section>

                    <section className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Headquarters city
                        <input
                          type="text"
                          value={firmData.settings.headquarters.city}
                          onChange={(event) => updateHeadquarters('city', event.target.value)}
                          disabled={!isFirmLeader || savingFirm}
                          required
                          placeholder="New York"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Headquarters country
                        <input
                          type="text"
                          value={firmData.settings.headquarters.country}
                          onChange={(event) => updateHeadquarters('country', event.target.value)}
                          disabled={!isFirmLeader || savingFirm}
                          required
                          placeholder="United States"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Main phone number
                        <input
                          type="tel"
                          value={firmData.settings.phone_number}
                          onChange={(event) => updateFirmSettings('phone_number', event.target.value)}
                          disabled={!isFirmLeader || savingFirm}
                          placeholder="+1 (555) 123-4567"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                        />
                      </label>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                        Website
                        <input
                          type="url"
                          value={firmData.settings.website}
                          onChange={(event) => updateFirmSettings('website', event.target.value)}
                          disabled={!isFirmLeader || savingFirm}
                          placeholder="https://www.examplefirm.com"
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                        />
                      </label>
                    </section>

                    {!isFirmLeader && (
                      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-200">
                        Only firm administrators and partners can update these records. Contact your firm admin if something needs to change.
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm dark:border-slate-700 dark:bg-slate-900/60">
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">Need to refresh your brand assets?</p>
                        <p className="text-slate-500 dark:text-slate-400">Send updated logos or color palettes to the AuditrUS support team.</p>
                      </div>
                      <a
                        href="mailto:support@auditrus.com?subject=Firm%20branding%20update"
                        className="inline-flex items-center gap-2 rounded-lg border border-blue-500 px-4 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-200 dark:hover:bg-blue-500/10"
                      >
                        <Mail className="h-4 w-4" />
                        Contact support
                      </a>
                    </div>

                    {isFirmLeader && (
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={savingFirm}
                          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-600"
                        >
                          {savingFirm ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                          {savingFirm ? 'Saving changes...' : 'Save firm settings'}
                        </button>
                      </div>
                    )}
                  </form>
                )}
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-6 p-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Security</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Update your password and review upcoming security enhancements.</p>
                </div>

                <form onSubmit={handlePasswordChange} className="space-y-5 rounded-lg border auditrus-panel bg-slate-50 p-5 dark:bg-slate-900/40">
                  <div>
                    <label htmlFor="newPassword" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      New password
                    </label>
                    <input
                      id="newPassword"
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(event) => setPasswordData((current) => ({ ...current, newPassword: event.target.value }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                      placeholder="Enter a strong password"
                    />
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Use at least 8 characters with a mix of letters, numbers, and symbols.</p>
                  </div>

                  <div>
                    <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Confirm new password
                    </label>
                    <input
                      id="confirmPassword"
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(event) => setPasswordData((current) => ({ ...current, confirmPassword: event.target.value }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                      placeholder="Re-enter password"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-600"
                  >
                    <Shield className="h-4 w-4" />
                    {savingPassword ? 'Updating...' : 'Update password'}
                  </button>
                </form>

                <section className="rounded-lg border border-slate-200 bg-white p-5 text-sm dark:border-slate-700 dark:bg-slate-900/50">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Two-factor authentication (coming soon)</h3>
                  <p className="mt-2 text-slate-600 dark:text-slate-300">
                    We are preparing support for authenticator apps and SMS-based verification. Once released, all administrators will be prompted to enable 2FA.
                  </p>
                  <button className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">
                    Join early access waitlist
                  </button>
                </section>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-6 p-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Notification preferences</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Choose which updates you receive.</p>
                </div>

                <form onSubmit={handleNotificationSave} className="space-y-4">
                  <div className="rounded-lg border auditrus-panel bg-slate-50 p-4 dark:bg-slate-900/40">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Daily email summary</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">A consolidated digest of new comments, assignments, and deadlines.</p>
                      </div>
                      <label className="relative inline-flex cursor-pointer">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={notificationPrefs.emailSummary}
                          onChange={() => toggleNotificationPref('emailSummary')}
                        />
                        <div className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-blue-600 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
                      </label>
                    </div>
                  </div>

                  <div className="rounded-lg border auditrus-panel bg-slate-50 p-4 dark:bg-slate-900/40">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Workpaper comments</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Get notified when teammates leave review notes or replies.</p>
                      </div>
                      <label className="relative inline-flex cursor-pointer">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={notificationPrefs.workpaperComments}
                          onChange={() => toggleNotificationPref('workpaperComments')}
                        />
                        <div className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-blue-600 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
                      </label>
                    </div>
                  </div>

                  <div className="rounded-lg border auditrus-panel bg-slate-50 p-4 dark:bg-slate-900/40">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Deadline alerts</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Push alerts for engagement phase transitions and outstanding approvals.</p>
                      </div>
                      <label className="relative inline-flex cursor-pointer">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={notificationPrefs.deadlineAlerts}
                          onChange={() => toggleNotificationPref('deadlineAlerts')}
                        />
                        <div className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-blue-600 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
                      </label>
                    </div>
                  </div>

                  <div className="rounded-lg border auditrus-panel bg-slate-50 p-4 dark:bg-slate-900/40">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Weekly digest</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Every Monday morning, receive a wrap-up of firm activity.</p>
                      </div>
                      <label className="relative inline-flex cursor-pointer">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={notificationPrefs.weeklyDigest}
                          onChange={() => toggleNotificationPref('weeklyDigest')}
                        />
                        <div className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-blue-600 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingNotifications}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-600"
                    >
                      <Save className="h-4 w-4" />
                      {savingNotifications ? 'Saving...' : 'Save notification settings'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'compliance' && (
              <div className="space-y-6 p-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Data & Compliance</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Review the safeguards that keep your audit files, evidence, and personal data protected.</p>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-lg border auditrus-panel bg-slate-50 p-4 dark:bg-slate-900/40">
                    <div className="flex items-start gap-3">
                      <Database className="h-5 w-5 text-blue-500" />
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Regional data residency</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Primary workloads operate in the AWS Africa (Cape Town) region with warm failover in the EU (Ireland) region. This topology satisfies POPIA residency requirements while providing an EU-aligned redundancy option upon request.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border auditrus-panel bg-slate-50 p-4 dark:bg-slate-900/40">
                    <div className="flex items-start gap-3">
                      <CalendarClock className="h-5 w-5 text-emerald-500" />
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Retention & deletion</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Engagement artefacts are retained for seven years by default in line with SAICA and IRBA guidance. Firm administrators can request accelerated deletion or extended retention windows per engagement from the compliance desk.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border auditrus-panel bg-slate-50 p-4 dark:bg-slate-900/40">
                    <div className="flex items-start gap-3">
                      <Shield className="h-5 w-5 text-purple-500" />
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Security attestations</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          AuditrUS is independently audited against SOC 2 Type II controls and performs annual POPIA impact assessments. ISO 27001 certification is in progress with completion targeted for Q4. Third-party vendor due diligence reports are available under NDA.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border auditrus-panel bg-slate-50 p-4 dark:bg-slate-900/40">
                    <div className="flex items-start gap-3">
                      <Shield className="h-5 w-5 text-sky-500" />
                      <div>
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">Encryption & access</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Evidence uploads are encrypted in transit (TLS 1.3) and at rest (AES-256) with per-tenant keys. Least-privilege RBAC is enforced via Supabase policies and quarterly access reviews, and audit logs retain immutable sign-off trails.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                  Need a signed DPA, sub-processor list, or bespoke retention schedule? Email <a href="mailto:compliance@auditrus.com" className="text-blue-600 hover:underline dark:text-blue-300">compliance@auditrus.com</a> and the compliance team will respond within one business day.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
