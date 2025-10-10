import { useEffect, useMemo, useState } from 'react';
import { Plus, FolderOpen, RotateCcw, Calendar, User, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  useEngagements,
  useCreateEngagement,
  useUpdateEngagement,
  useDeleteEngagement,
  type Engagement,
} from '../../lib/hooks/engagements';
import { useClients } from '../../lib/hooks/clients';
import { supabase } from '../../lib/supabase';

interface EngagementsViewProps {
  clientId?: string;
  onViewChange: (view: string, engagementId?: string) => void;
}

interface EngagementEditFormProps {
  engagement: Engagement;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    periodStart: string;
    periodEnd: string;
    status: Engagement['status'];
    partnerId?: string;
  }) => Promise<void>;
}

function EngagementEditForm({ engagement, isSubmitting, onClose, onSubmit }: EngagementEditFormProps) {
  const { partners } = usePartners(engagement.firm_id);
  const [name, setName] = useState(engagement.name);
  const [periodStart, setPeriodStart] = useState(engagement.period_start?.split('T')[0] ?? engagement.period_start);
  const [periodEnd, setPeriodEnd] = useState(engagement.period_end?.split('T')[0] ?? engagement.period_end);
  const [status, setStatus] = useState<Engagement['status']>(engagement.status);
  const [partnerId, setPartnerId] = useState(engagement.engagement_partner_id ?? '');
  const [error, setError] = useState('');

  const statusOptions: { value: Engagement['status']; label: string }[] = [
    { value: 'planning', label: 'Planning' },
    { value: 'fieldwork', label: 'Fieldwork' },
    { value: 'review', label: 'Review' },
    { value: 'complete', label: 'Complete' },
  ];

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!periodStart || !periodEnd) {
      setError('Please provide both period start and end dates.');
      return;
    }

    try {
      await onSubmit({
        name,
        periodStart,
        periodEnd,
        status,
        partnerId: partnerId || undefined,
      });
    } catch (submissionError) {
      setError(
        submissionError instanceof Error ? submissionError.message : 'Failed to update engagement. Please try again.'
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto dark:bg-slate-800 dark:text-slate-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4 dark:text-slate-100">Edit Engagement</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded dark:bg-red-500/10 dark:border-red-500/40 dark:text-red-200">
              {error}
            </div>
          )}

          <InputField
            id="edit_engagement_name"
            label="Engagement Name *"
            value={name}
            onChange={setName}
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField
              id="edit_period_start"
              label="Period Start *"
              type="date"
              value={periodStart}
              onChange={setPeriodStart}
              required
            />
            <InputField
              id="edit_period_end"
              label="Period End *"
              type="date"
              value={periodEnd}
              onChange={setPeriodEnd}
              required
            />
          </div>

          <SelectField
            id="edit_status"
            label="Status"
            value={status}
            onChange={(value) => setStatus(value as Engagement['status'])}
            options={statusOptions.map((option) => ({ value: option.value, label: option.label }))}
          />

          <SelectField
            id="edit_partner"
            label="Engagement Partner"
            value={partnerId}
            onChange={setPartnerId}
            options={partners.map((partner) => ({
              value: partner.id,
              label: partner.role ? `${partner.full_name} (${partner.role})` : partner.full_name,
            }))}
            disabled={partners.length === 0}
          />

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
              disabled={isSubmitting}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteEngagementDialogProps {
  engagement: Engagement;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isLoading: boolean;
}

function DeleteEngagementDialog({ engagement, onClose, onConfirm, isLoading }: DeleteEngagementDialogProps) {
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setError('');
    try {
      await onConfirm();
    } catch (confirmationError) {
      setError(
        confirmationError instanceof Error ? confirmationError.message : 'Failed to delete engagement. Please try again.'
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md dark:bg-slate-800 dark:text-slate-100">
        <div className="flex items-center gap-3 text-red-600 dark:text-red-300 mb-4">
          <AlertTriangle className="h-6 w-6" />
          <h2 className="text-lg font-semibold">Delete engagement</h2>
        </div>
        <p className="text-sm text-gray-600 dark:text-slate-300 mb-4">
          Are you sure you want to delete <span className="font-semibold text-gray-900 dark:text-slate-100">{engagement.name}</span>? This action cannot be undone.
        </p>
        {error && (
          <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
            {error}
          </div>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Deleting...' : 'Delete engagement'}
          </button>
        </div>
      </div>
    </div>
  );
}

type Partner = {
  id: string;
  full_name: string;
  role: string | null;
};

export function EngagementsView({ clientId, onViewChange }: EngagementsViewProps) {
  const { profile } = useAuth();
  const firmId = profile?.firm_id ?? undefined;
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editingEngagement, setEditingEngagement] = useState<Engagement | null>(null);
  const [engagementToDelete, setEngagementToDelete] = useState<Engagement | null>(null);

  const updateEngagement = useUpdateEngagement();
  const deleteEngagement = useDeleteEngagement();

  const {
    data: engagements = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useEngagements(firmId, clientId);

  const handleRefetch = () => {
    void refetch();
  };

  const dismissFeedbackLater = () => {
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleEngagementUpdate = async (
    engagement: Engagement,
    values: { name: string; periodStart: string; periodEnd: string; status: Engagement['status']; partnerId?: string }
  ) => {
    if (!profile?.firm_id || !profile.id) {
      throw new Error('Missing firm or user context.');
    }

    await updateEngagement.mutateAsync({
      firmId: profile.firm_id,
      engagementId: engagement.id,
      clientId: clientId ?? engagement.client_id,
      name: values.name,
      periodStart: values.periodStart,
      periodEnd: values.periodEnd,
      status: values.status,
      partnerId: values.partnerId,
      profileId: profile.id,
    });

    handleRefetch();
    setFeedback(`Engagement "${values.name}" updated successfully.`);
    dismissFeedbackLater();
  };

  const handleEngagementDelete = async (engagement: Engagement) => {
    if (!profile?.firm_id || !profile.id) {
      throw new Error('Missing firm or user context.');
    }

    await deleteEngagement.mutateAsync({
      firmId: profile.firm_id,
      engagementId: engagement.id,
      clientId: clientId ?? engagement.client_id,
      profileId: profile.id,
      engagementName: engagement.name,
    });

    handleRefetch();
    setFeedback(`Engagement "${engagement.name}" deleted.`);
    dismissFeedbackLater();
  };

  return (
    <div className="p-8 bg-slate-100 dark:bg-slate-900 dark:text-slate-100 min-h-full">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-slate-100">Engagements</h1>
          <p className="text-gray-600 mt-2 dark:text-slate-300">
            {clientId ? 'Client engagements' : 'All firm engagements'}
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors dark:bg-blue-500 dark:hover:bg-blue-600"
        >
          <Plus className="h-5 w-5" />
          New Engagement
        </button>
      </div>

      {isError && (
        <div className="mb-6 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
          <span>{error instanceof Error ? error.message : 'Unable to load engagements right now.'}</span>
          <button
            onClick={handleRefetch}
            className="inline-flex items-center gap-2 rounded-md border border-red-300 px-3 py-1 text-red-700 hover:bg-red-100 dark:border-red-500/50 dark:text-red-200 dark:hover:bg-red-500/20"
          >
            <RotateCcw className="h-4 w-4" />
            Retry
          </button>
        </div>
      )}

      {feedback && (
        <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {editingEngagement && (
        <EngagementEditForm
          engagement={editingEngagement}
          isSubmitting={updateEngagement.isPending}
          onClose={() => setEditingEngagement(null)}
          onSubmit={async (values) => {
            try {
              await handleEngagementUpdate(editingEngagement, values);
              setEditingEngagement(null);
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Failed to update engagement. Please try again.';
              setFeedback(message);
              dismissFeedbackLater();
            }
          }}
        />
      )}

      {engagementToDelete && (
        <DeleteEngagementDialog
          engagement={engagementToDelete}
          isLoading={deleteEngagement.isPending}
          onClose={() => setEngagementToDelete(null)}
          onConfirm={async () => {
            try {
              await handleEngagementDelete(engagementToDelete);
              setEngagementToDelete(null);
            } catch (error) {
              const errorMessage =
                error instanceof Error ? error.message : 'Failed to delete engagement. Please try again.';
              setFeedback(errorMessage);
              dismissFeedbackLater();
            }
          }}
        />
      )}

      {firmId && showForm && (
        <EngagementForm
          firmId={firmId}
          clientId={clientId}
          onClose={() => setShowForm(false)}
          onSuccess={(message) => {
            setShowForm(false);
            setFeedback(message);
            dismissFeedbackLater();
            handleRefetch();
          }}
        />
      )}

      {!firmId ? (
        <EmptyState
          icon={FolderOpen}
          title="No firm selected"
          description="Engagements become available once you join a firm."
        />
      ) : isLoading ? (
        <SkeletonList />
      ) : engagements.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No engagements found"
          description="Create your first engagement to get started."
          actionLabel="New Engagement"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <div className="space-y-4">
          {engagements.map((engagement) => (
            <EngagementCard
              key={engagement.id}
              engagement={engagement}
              onViewChange={onViewChange}
              onEdit={(item) => setEditingEngagement(item)}
              onDelete={(item) => setEngagementToDelete(item)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function EngagementCard({
  engagement,
  onViewChange,
  onEdit,
  onDelete,
}: {
  engagement: Engagement;
  onViewChange: EngagementsViewProps['onViewChange'];
  onEdit: (engagement: Engagement) => void;
  onDelete: (engagement: Engagement) => void;
}) {
  const statusColors: Record<string, string> = useMemo(
    () => ({
      planning: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-200',
      fieldwork: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
      review: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200',
      complete: 'bg-green-100 text-green-800 dark:bg-emerald-500/20 dark:text-emerald-200',
    }),
    []
  );

  const statusLabel = engagement.status.charAt(0).toUpperCase() + engagement.status.slice(1);

  return (
    <div
      className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 cursor-pointer dark:bg-slate-800 dark:hover:shadow-slate-900/50"
      onClick={() => onViewChange('workpapers', engagement.id)}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-slate-100">{engagement.name}</h3>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[engagement.status] ?? 'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-200'}`}>
              {statusLabel}
            </span>
          </div>
          <p className="text-gray-600 mb-3 dark:text-slate-300">
            {typeof engagement.clients === 'object' && engagement.clients?.name}
          </p>
          <div className="flex items-center gap-6 text-sm text-gray-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 dark:text-slate-300" />
              <span>
                {new Date(engagement.period_start).toLocaleDateString()} -{' '}
                {new Date(engagement.period_end).toLocaleDateString()}
              </span>
            </div>
            {engagement.profiles && typeof engagement.profiles === 'object' && (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 dark:text-slate-300" />
                <span className="text-gray-600 dark:text-slate-300">{engagement.profiles.full_name}</span>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onEdit(engagement);
            }}
            className="rounded-md border border-gray-200 p-2 text-gray-500 transition-colors hover:border-blue-200 hover:text-blue-600 dark:border-slate-600 dark:text-slate-300 dark:hover:border-blue-500/60 dark:hover:text-blue-300"
            title="Edit engagement"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete(engagement);
            }}
            className="rounded-md border border-gray-200 p-2 text-red-500 transition-colors hover:border-red-200 hover:text-red-600 dark:border-slate-600 dark:text-red-300 dark:hover:border-red-500/60 dark:hover:text-red-200"
            title="Delete engagement"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface EngagementFormProps {
  firmId: string;
  clientId?: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function EngagementForm({ firmId, clientId, onClose, onSuccess }: EngagementFormProps) {
  const { profile } = useAuth();
  const { data: clients = [] } = useClients(firmId);
  const { partners } = usePartners(firmId);
  const [selectedClient, setSelectedClient] = useState(clientId || '');
  const [name, setName] = useState('');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [partnerId, setPartnerId] = useState('');
  const [error, setError] = useState('');
  const createEngagement = useCreateEngagement();

  useEffect(() => {
    if (!clientId && clients.length > 0) {
      setSelectedClient(clients[0].id);
    }
  }, [clientId, clients]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!selectedClient) {
      setError('Please select a client');
      return;
    }

    if (!profile?.id) {
      setError('Missing user information for engagement creation.');
      return;
    }

    try {
      await createEngagement.mutateAsync({
        firmId,
        clientId: selectedClient,
        name,
        periodStart,
        periodEnd,
        partnerId,
        createdBy: profile.id,
      });
      onSuccess(`Engagement "${name}" created successfully.`);
    } catch (mutationError) {
      setError(mutationError instanceof Error ? mutationError.message : 'Failed to create engagement. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto dark:bg-slate-800 dark:text-slate-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4 dark:text-slate-100">Create New Engagement</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded dark:bg-red-500/10 dark:border-red-500/40 dark:text-red-200">
              {error}
            </div>
          )}

          <SelectField
            id="client"
            label="Client *"
            value={selectedClient}
            onChange={setSelectedClient}
            disabled={Boolean(clientId)}
            options={clients.map((client) => ({ value: client.id, label: client.name }))}
          />

          <InputField
            id="name"
            label="Engagement Name *"
            value={name}
            onChange={setName}
            placeholder="FY 2024 Audit"
            required
          />

          <InputField
            id="periodStart"
            label="Period Start *"
            type="date"
            value={periodStart}
            onChange={setPeriodStart}
            required
          />

          <InputField
            id="periodEnd"
            label="Period End *"
            type="date"
            value={periodEnd}
            onChange={setPeriodEnd}
            required
          />

          <SelectField
            id="partner"
            label="Engagement Partner"
            value={partnerId}
            onChange={setPartnerId}
            options={partners.map((partner) => ({
              value: partner.id,
              label: partner.role ? `${partner.full_name} (${partner.role})` : partner.full_name,
            }))}
          />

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
              disabled={createEngagement.isPending}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {createEngagement.isPending ? 'Creating...' : 'Create Engagement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function usePartners(firmId?: string) {
  const [partners, setPartners] = useState<Partner[]>([]);

  useEffect(() => {
    if (!firmId) return;

    const loadPartners = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('firm_id', firmId)
        .in('role', ['admin', 'partner', 'manager'])
        .eq('is_active', true)
        .order('full_name');

      setPartners((data as Partner[]) || []);
    };

    void loadPartners();
  }, [firmId]);

  return { partners };
}

function InputField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        placeholder={placeholder}
        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
      />
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-slate-500"
      >
        <option value="">Select an option</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function SkeletonList() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white rounded-lg shadow p-6 animate-pulse dark:bg-slate-800">
          <div className="h-6 bg-gray-200 rounded w-1/2 mb-4 dark:bg-slate-700" />
          <div className="h-4 bg-gray-200 rounded w-3/4 dark:bg-slate-700" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: typeof FolderOpen;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-white rounded-lg shadow p-12 text-center dark:bg-slate-800">
      <Icon className="h-12 w-12 text-gray-400 mx-auto mb-4 dark:text-slate-500" />
      <h3 className="text-lg font-semibold text-gray-900 mb-2 dark:text-slate-100">{title}</h3>
      <p className="text-gray-600 mb-6 dark:text-slate-300">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors dark:bg-blue-500 dark:hover:bg-blue-600"
        >
          <Plus className="h-5 w-5" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

