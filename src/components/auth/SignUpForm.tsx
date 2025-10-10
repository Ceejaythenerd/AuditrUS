can import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Building2, CheckCircle2, ShieldCheck, Sparkles, Users2 } from 'lucide-react';
import { clsx } from 'clsx';

export function SignUpForm({ onToggle }: { onToggle: () => void }) {
  const [firmName, setFirmName] = useState('');
  const [industry, setIndustry] = useState('');
  const [teamSize, setTeamSize] = useState('');
  const [fiscalYearEnd, setFiscalYearEnd] = useState('');
  const [timezone, setTimezone] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [website, setWebsite] = useState('');
  const [hqCity, setHqCity] = useState('');
  const [hqCountry, setHqCountry] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const normalizedFirmName = firmName.trim();
      const baseSlug = normalizedFirmName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const slug = `${baseSlug || 'firm'}-${crypto.randomUUID().slice(0, 8)}`;

      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (signUpError) throw signUpError;

      if (authData.user) {
        const firmId = crypto.randomUUID();

        const { error: firmError } = await supabase
          .from('firms')
          .insert({
            id: firmId,
            name: normalizedFirmName,
            slug,
            settings: {
              industry: industry.trim(),
              team_size: teamSize.trim(),
              fiscal_year_end: fiscalYearEnd.trim(),
              timezone: timezone.trim(),
              phone_number: phoneNumber.trim(),
              website: website.trim(),
              headquarters: {
                city: hqCity.trim(),
                country: hqCountry.trim(),
              },
              created_via: 'self_service_signup',
            },
          });

        if (firmError) throw firmError;

        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: authData.user.id,
            firm_id: firmId,
            email: authData.user.email!,
            full_name: fullName,
            role: 'partner',
          });

        if (profileError) throw profileError;

        setSuccess(true);
        setLoading(false);
      }
    } catch (err: any) {
      if (err?.code === '23505') {
        setError('A workspace with this firm information already exists. Try a different firm name.');
      } else {
        setError(err?.message ?? 'Something went wrong while creating your workspace. Please try again.');
      }
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="relative mx-auto flex w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-slate-200">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 p-10 text-white lg:flex lg:w-5/12">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/80">
              <Sparkles className="h-3.5 w-3.5" /> AuditrUS
            </span>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.22em] text-white/70">
              Audit with Clarity. Collaborate with Confidence.
            </p>
            <p className="mt-6 text-sm text-white/80">
              Your workspace is live. Invite your team, import existing workpapers, and get ready for your next audit.
            </p>
          </div>
          <div className="space-y-3 text-sm text-white/70">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-200" />
              Enterprise-grade controls out of the box
            </div>
            <div className="flex items-center gap-3">
              <Users2 className="h-5 w-5 text-emerald-200" />
              Collaborate securely with your entire team
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col items-center justify-center gap-6 p-10 text-center sm:p-16 lg:w-7/12">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-semibold text-slate-900">Your firm workspace is ready</h2>
            <p className="text-sm text-slate-600">
              Check your inbox to verify your email. Once confirmed, sign in to begin configuring templates, roles, and engagements.
            </p>
          </div>
          <button
            onClick={onToggle}
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-slate-200">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 p-10 text-white lg:flex lg:w-5/12">
        <div className="space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/80">
            <Sparkles className="h-3.5 w-3.5" /> AuditrUS
          </span>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/70">
            Audit with Clarity. Collaborate with Confidence.
          </p>
          <h1 className="text-3xl font-semibold leading-tight">Launch a modern audit workspace in minutes</h1>
          <p className="text-sm text-white/80">
            Tailor your workflows, assign roles, and keep every engagement on schedule with the AuditrUS platform.
          </p>
        </div>
        <div className="space-y-3 text-sm text-white/70">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-200" />
            Built for regulatory-grade security
          </div>
          <div className="flex items-center gap-3">
            <Users2 className="h-5 w-5 text-emerald-200" />
            Invite partners, managers, and staff with granular access
          </div>
        </div>
      </div>

      <div className="flex w-full flex-col gap-8 p-8 sm:p-12 lg:w-7/12 lg:p-14">
        <div className="space-y-3 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <Building2 className="h-4 w-4" /> Create your AuditrUS workspace
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Tell us about your firm</h2>
          <p className="text-sm text-slate-600">We’ll use this information to preset templates, branding, and compliance defaults.</p>
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-slate-500">Audit with Clarity. Collaborate with Confidence.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <section className="space-y-5">
            <div>
              <label htmlFor="firmName" className="mb-1 block text-sm font-medium text-slate-700">
                Firm Name
              </label>
              <input
                id="firmName"
                type="text"
                value={firmName}
                onChange={(e) => setFirmName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Acme Assurance LLP"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="industry" className="mb-1 block text-sm font-medium text-slate-700">
                  Industry Focus
                </label>
                <input
                  id="industry"
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Public company audits"
                />
              </div>
              <div>
                <label htmlFor="teamSize" className="mb-1 block text-sm font-medium text-slate-700">
                  Team Size
                </label>
                <input
                  id="teamSize"
                  type="number"
                  min={1}
                  value={teamSize}
                  onChange={(e) => setTeamSize(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="25"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="fiscalYearEnd" className="mb-1 block text-sm font-medium text-slate-700">
                  Fiscal Year End
                </label>
                <input
                  id="fiscalYearEnd"
                  type="text"
                  value={fiscalYearEnd}
                  onChange={(e) => setFiscalYearEnd(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="February 28"
                />
              </div>
              <div>
                <label htmlFor="timezone" className="mb-1 block text-sm font-medium text-slate-700">
                  Primary Timezone
                </label>
                <input
                  id="timezone"
                  type="text"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Africa/Johannesburg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="hqCity" className="mb-1 block text-sm font-medium text-slate-700">
                  Headquarters City
                </label>
                <input
                  id="hqCity"
                  type="text"
                  value={hqCity}
                  onChange={(e) => setHqCity(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Johannesburg"
                />
              </div>
              <div>
                <label htmlFor="hqCountry" className="mb-1 block text-sm font-medium text-slate-700">
                  Headquarters Country
                </label>
                <input
                  id="hqCountry"
                  type="text"
                  value={hqCountry}
                  onChange={(e) => setHqCountry(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="South Africa"
                />
              </div>
              <div>
                <label htmlFor="phoneNumber" className="mb-1 block text-sm font-medium text-slate-700">
                  Main Phone Number
                </label>
                <input
                  id="phoneNumber"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="+27 (0)11 555 1234"
                />
              </div>
              <div>
                <label htmlFor="website" className="mb-1 block text-sm font-medium text-slate-700">
                  Firm Website
                </label>
                <input
                  id="website"
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://www.examplefirm.co.za"
                />
              </div>
            </div>
          </section>

          <div className="space-y-6">
            <div>
              <label htmlFor="fullName" className="mb-1 block text-sm font-medium text-slate-700">
                Your Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Jordan Blake"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
                  Work Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="you@firm.com"
                />
              </div>
              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Minimum 6 characters"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={clsx(
              'group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
              loading && 'cursor-wait opacity-80',
            )}
          >
            <span className={clsx('transition', loading && 'translate-y-6 opacity-0')}>Create workspace</span>
            <span
              className={clsx(
                'pointer-events-none absolute inset-0 flex items-center justify-center gap-2 transition',
                loading ? 'translate-y-0 opacity-100' : '-translate-y-6 opacity-0',
              )}
            >
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Creating workspace
            </span>
          </button>
        </form>

        <div className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <button onClick={onToggle} className="font-semibold text-blue-600 hover:text-blue-700">
            Sign in instead
          </button>
        </div>
      </div>
    </div>
  );
}
