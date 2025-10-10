import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  DownloadCloud,
  FileSearch,
  Plug,
  PlugZap,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useSarsIntegration, SarsCredentials } from '../../lib/hooks/sarsIntegration';

const defaultTasks = [
  {
    id: 'vat-201',
    name: 'Prepare VAT201 return',
    description: 'Reconcile VAT input/output for the latest period and queue SARS submission.',
    dueInDays: 5,
  },
  {
    id: 'emp-501',
    name: 'EMP501 declaration',
    description: 'Validate payroll reconciliations and generate the EMP501 file for SARS eFiling.',
    dueInDays: 18,
  },
  {
    id: 'it14sd',
    name: 'IT14SD supporting schedules',
    description: 'Compile supporting schedules for corporate income tax return and match SARS assessments.',
    dueInDays: 32,
  },
];

export function TaxAuditView() {
  const { state, loading, connect, disconnect, sync, statusText } = useSarsIntegration();
  const [formState, setFormState] = useState<SarsCredentials>({
    taxNumber: state.credentials?.taxNumber ?? '',
    clientId: state.credentials?.clientId ?? '',
    clientSecret: state.credentials?.clientSecret ?? '',
  });
  const [feedback, setFeedback] = useState<string>('');
  const [error, setError] = useState<string>('');

  const pendingTasks = useMemo(() => defaultTasks.sort((a, b) => a.dueInDays - b.dueInDays), []);

  const handleConnect = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback('');
    setError('');
    try {
      await connect(formState);
      setFeedback('SARS connection successful. You can now pull tax data directly into AuditrUS.');
    } catch (integrationError: any) {
      setError(integrationError?.message ?? 'Unable to connect to SARS.');
    }
  };

  const handleDisconnect = () => {
    disconnect();
    setFeedback('SARS integration disconnected. Local credentials have been cleared.');
    setError('');
  };

  const handleSync = async () => {
    setFeedback('');
    setError('');
    try {
      const lastSync = await sync();
      setFeedback(`SARS data refreshed ${lastSync ? new Date(lastSync).toLocaleString() : 'just now'}.`);
    } catch (integrationError: any) {
      setError(integrationError?.message ?? 'Unable to sync with SARS currently.');
    }
  };

  return (
    <div className="max-w-6xl space-y-8 px-6 py-8">
      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/20 dark:text-blue-200">
          <FileSearch className="h-3.5 w-3.5" /> Tax audit workspace
        </div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Tax audit & SARS integration</h1>
        <p className="max-w-3xl text-sm text-slate-600 dark:text-slate-400">
          Manage South African tax engagements, reconcile indirect taxes, and sync filing data directly with SARS eFiling
          without leaving AuditrUS.
        </p>
      </header>

      {(feedback || error) && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200'
          }`}
        >
          {feedback || error}
        </div>
      )}

      <section className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border auditrus-panel bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">SARS connection</p>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Integration status</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">{statusText}</p>
                {state.lastSync && (
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    Last sync: {new Date(state.lastSync).toLocaleString()}
                  </p>
                )}
              </div>
              <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${state.connected ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200' : 'bg-slate-200 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300'}`}>
                {state.connected ? <ShieldCheck className="h-4 w-4" /> : <Plug className="h-4 w-4" />}
                {state.connected ? 'Secure session active' : 'No active connection'}
              </div>
            </div>

            <form onSubmit={handleConnect} className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Registered tax number
                  <input
                    type="text"
                    value={formState.taxNumber}
                    onChange={(event) => setFormState((prev) => ({ ...prev, taxNumber: event.target.value }))}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                    placeholder="1234567890"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  SARS client ID
                  <input
                    type="text"
                    value={formState.clientId}
                    onChange={(event) => setFormState((prev) => ({ ...prev, clientId: event.target.value }))}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                    placeholder="Your SARS platform client ID"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">
                  SARS client secret
                  <input
                    type="password"
                    value={formState.clientSecret}
                    onChange={(event) => setFormState((prev) => ({ ...prev, clientSecret: event.target.value }))}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/30"
                    placeholder="••••••••••"
                  />
                  <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                    Store your credentials in a secure password manager. AuditrUS only persists encrypted tokens in local storage.
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  <Plug className="h-4 w-4" />
                  {loading ? 'Connecting…' : 'Connect to SARS'}
                </button>
                {state.connected && (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <PlugZap className="h-4 w-4" />
                    Disconnect
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSync}
                  disabled={loading || !state.connected}
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-500 px-4 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-400 dark:text-blue-200 dark:hover:bg-blue-500/10"
                >
                  <RefreshCw className="h-4 w-4" />
                  {loading ? 'Syncing…' : 'Pull SARS data'}
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-2xl border auditrus-panel bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex items-center gap-3">
              <DownloadCloud className="h-5 w-5 text-blue-500" />
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Tax evidence imports</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Centralise VAT, PAYE, and income tax submissions side-by-side with audit evidence.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-900/60">
                <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Recent SARS pulls</p>
                <ul className="mt-2 space-y-2 text-slate-600 dark:text-slate-300">
                  <li className="flex items-center justify-between">
                    <span>VAT201 assessment</span>
                    <span className="text-xs text-slate-400">{state.lastSync ? new Date(state.lastSync).toLocaleDateString() : 'Pending'}</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>EMP201 payroll return</span>
                    <span className="text-xs text-slate-400">Pending</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>ITR14 provisional</span>
                    <span className="text-xs text-slate-400">Pending</span>
                  </li>
                </ul>
              </div>
              <div className="rounded-xl border auditrus-panel bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-900/60">
                <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Manual uploads</p>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  Drag-and-drop SARS statements or CSV exports to attach them to the active engagement.
                </p>
                <button className="mt-3 inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-blue-500 hover:text-blue-600 dark:border-slate-600 dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-200">
                  <Building2 className="h-4 w-4" />
                  Upload supporting docs
                </button>
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border auditrus-panel bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-500" />
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Tax control centre</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Track filing deadlines and potential SARS queries.</p>
              </div>
            </div>

            <ul className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              {pendingTasks.map((task) => (
                <li key={task.id} className="rounded-lg border auditrus-panel border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900/60">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{task.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{task.description}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5" /> due in {task.dueInDays}d
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border auditrus-panel bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-blue-500" />
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Risk & query log</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Surface SARS correspondence and action items.</p>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li>• Pending SARS verification for VAT201 period 2024/07.</li>
              <li>• Awaiting supporting documents for EMP501 reconciliation.</li>
              <li>• Draft response letter prepared for IT14SD variance.</li>
            </ul>
          </div>
        </aside>
      </section>
    </div>
  );
}
