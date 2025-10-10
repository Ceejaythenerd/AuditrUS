import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { LogIn } from 'lucide-react';
import { clsx } from 'clsx';

export function LoginForm({ onToggle }: { onToggle: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error } = await signIn(email, password);

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  return (
    <div className="relative mx-auto flex w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-slate-200">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 p-10 text-white lg:flex lg:w-5/12">
        <div>
          <span className="inline-flex items-center rounded-full bg-white/20 px-3 py-1 text-xs font-medium uppercase tracking-wide text-white/80">
            AuditrUS
          </span>
          <h1 className="mt-6 text-3xl font-semibold leading-tight">Audit smarter with AuditrUS</h1>
          <p className="mt-2 text-sm text-white/75">Audit with Clarity. Collaborate with Confidence.</p>
          <p className="mt-3 text-sm text-white/80">
            Centralize working papers, streamline reviews, and keep every engagement on track with a platform designed for modern audit teams.
          </p>
        </div>
        <div className="space-y-2 text-sm text-white/70">
          <p className="font-medium text-white">Why teams choose AuditrUS:</p>
          <ul className="space-y-1">
            <li className="flex items-center gap-2">
              <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />Granular sign-offs with a full audit trail
            </li>
            <li className="flex items-center gap-2">
              <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />Customizable workpaper templates
            </li>
            <li className="flex items-center gap-2">
              <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />Role-based controls for every engagement
            </li>
          </ul>
        </div>
      </div>

      <div className="flex w-full flex-col gap-8 p-8 sm:p-12 lg:w-7/12 lg:p-14">
        <div className="space-y-2 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <LogIn className="h-4 w-4" />
            Welcome back to AuditrUS
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Sign in to your workspace</h2>
          <p className="text-sm text-slate-600">Enter your credentials to access dashboards, engagements, and your team.</p>
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-slate-500">Audit with Clarity. Collaborate with Confidence.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="you@company.com"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-sm font-medium text-slate-700">
              <label htmlFor="password">Password</label>
              <button type="button" className="text-xs font-medium text-blue-600 hover:text-blue-700">
                Forgot password?
              </button>
            </div>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={clsx(
              'group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
              loading && 'cursor-wait opacity-80',
            )}
          >
            <span className={clsx('transition', loading && 'translate-y-6 opacity-0')}>Sign In</span>
            <span
              className={clsx(
                'pointer-events-none absolute inset-0 flex items-center justify-center gap-2 transition',
                loading ? 'translate-y-0 opacity-100' : '-translate-y-6 opacity-0',
              )}
            >
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Signing In
            </span>
          </button>
        </form>

        <div className="text-center text-sm text-slate-600">
          Don't have an account?{' '}
          <button onClick={onToggle} className="font-semibold text-blue-600 hover:text-blue-700">
            Create your firm workspace
          </button>
        </div>
      </div>
    </div>
  );
}
