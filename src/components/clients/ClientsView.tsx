import { useMemo, useState } from 'react';
import { Plus, Search, Building2, Calendar, RotateCcw, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  useClients,
  useCreateClient,
  useUpdateClient,
  useDeleteClient,
  type Client,
} from '../../lib/hooks/clients';

interface ClientsViewProps {
  onViewChange: (view: string, clientId?: string) => void;
}

interface ClientEditFormProps {
  firmId: string;
  userId: string;
  client: Client;
  onClose: () => void;
  onSuccess: (message: string) => void;
  mutation: ReturnType<typeof useUpdateClient>;
}

function ClientEditForm({ firmId, userId, client, onClose, onSuccess, mutation }: ClientEditFormProps) {
  const [name, setName] = useState(client.name);
  const [industry, setIndustry] = useState(client.industry ?? '');
  const [fiscalYearEnd, setFiscalYearEnd] = useState(client.fiscal_year_end ?? '');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await mutation.mutateAsync({
        firmId,
        userId,
        clientId: client.id,
        name,
        industry,
        fiscalYearEnd,
      });
      onSuccess(`Client "${name}" updated successfully.`);
    } catch (mutationError) {
      setError(
        mutationError instanceof Error ? mutationError.message : 'Failed to update client. Please try again.'
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md dark:bg-slate-800 dark:text-slate-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4 dark:text-slate-100">Edit Client</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded dark:bg-red-500/10 dark:border-red-500/40 dark:text-red-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="edit_name" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Client Name *
            </label>
            <input
              id="edit_name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="edit_industry" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Industry
            </label>
            <input
              id="edit_industry"
              type="text"
              value={industry}
              onChange={(event) => setIndustry(event.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="edit_fye" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Fiscal Year End
            </label>
            <input
              id="edit_fye"
              type="text"
              value={fiscalYearEnd}
              onChange={(event) => setFiscalYearEnd(event.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors dark:border-slate-600 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              {mutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteClientDialogProps {
  client: Client;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isLoading: boolean;
}

function DeleteClientDialog({ client, onClose, onConfirm, isLoading }: DeleteClientDialogProps) {
  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md dark:bg-slate-800 dark:text-slate-100">
        <div className="flex items-center gap-3 text-red-600 dark:text-red-300 mb-4">
          <AlertTriangle className="h-6 w-6" />
          <h2 className="text-lg font-semibold">Archive client</h2>
        </div>
        <p className="text-sm text-gray-600 dark:text-slate-300 mb-6">
          Are you sure you want to archive <span className="font-semibold text-gray-900 dark:text-slate-100">{client.name}</span>? This will hide the client from active lists but preserve its data.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors dark:border-slate-600 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Archiving...' : 'Archive client'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ClientsView({ onViewChange }: ClientsViewProps) {
  const { profile } = useAuth();
  const firmId = profile?.firm_id ?? undefined;
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);

  const {
    data: clients = [],
    isLoading,
    isError,
    refetch,
    error,
  } = useClients(firmId);

  const updateClient = useUpdateClient();
  const deleteClient = useDeleteClient();

  const filteredClients = useMemo(
    () =>
      clients.filter((client: Client) =>
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (client.industry?.toLowerCase() || '').includes(searchTerm.toLowerCase())
      ),
    [clients, searchTerm]
  );

  return (
    <div className="p-8 bg-slate-100 dark:bg-slate-900 dark:text-slate-100 min-h-full">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-slate-100">Clients</h1>
          <p className="text-gray-600 mt-2 dark:text-slate-300">Manage your audit clients</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors dark:bg-blue-500 dark:hover:bg-blue-600"
        >
          <Plus className="h-5 w-5" />
          Add Client
        </button>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Search clients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
          />
        </div>
      </div>

      {isError && (
        <div className="mb-6 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
          <span>{error instanceof Error ? error.message : 'Unable to load clients right now.'}</span>
          <button
            onClick={() => refetch()}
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

      {showForm && (
        <ClientForm
          firmId={firmId!}
          userId={profile?.id!}
          onClose={() => setShowForm(false)}
          onSuccess={(message) => {
            setShowForm(false);
            setFeedback(message);
            setTimeout(() => setFeedback(null), 4000);
          }}
        />
      )}

      {editingClient && firmId && profile?.id && (
        <ClientEditForm
          client={editingClient}
          firmId={firmId}
          userId={profile.id}
          onClose={() => setEditingClient(null)}
          onSuccess={(message) => {
            setEditingClient(null);
            setFeedback(message);
            setTimeout(() => setFeedback(null), 4000);
          }}
          mutation={updateClient}
        />
      )}

      {clientToDelete && firmId && profile?.id && (
        <DeleteClientDialog
          client={clientToDelete}
          onClose={() => setClientToDelete(null)}
          onConfirm={async () => {
            try {
              await deleteClient.mutateAsync({
                firmId,
                userId: profile.id!,
                clientId: clientToDelete.id,
                clientName: clientToDelete.name,
              });
              setFeedback(`Client "${clientToDelete.name}" archived successfully.`);
              setTimeout(() => setFeedback(null), 4000);
            } catch (mutationError) {
              setFeedback(
                mutationError instanceof Error
                  ? mutationError.message
                  : 'Failed to archive client. Please try again.'
              );
              setTimeout(() => setFeedback(null), 4000);
            } finally {
              setClientToDelete(null);
            }
          }}
          isLoading={deleteClient.isPending}
        />
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-lg shadow p-6 animate-pulse dark:bg-slate-800">
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-4 dark:bg-slate-700"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 dark:bg-slate-700"></div>
            </div>
          ))}
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center dark:bg-slate-800">
          <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4 dark:text-slate-500" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2 dark:text-slate-100">No clients found</h3>
          <p className="text-gray-600 mb-6 dark:text-slate-300">
            {searchTerm ? 'Try adjusting your search' : 'Get started by adding your first client'}
          </p>
          {!searchTerm && (
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <Plus className="h-5 w-5" />
              Add Client
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClients.map((client) => (
            <div
              key={client.id}
              className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 dark:bg-slate-800 dark:hover:shadow-slate-900/50"
            >
              <div className="flex items-start justify-between mb-4">
                <div
                  className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center dark:bg-blue-500/20 cursor-pointer"
                  onClick={() => onViewChange('engagements', client.id)}
                >
                  <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-300" />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingClient(client)}
                    className="rounded-md border border-gray-200 p-2 text-gray-500 transition-colors hover:border-blue-200 hover:text-blue-600 dark:border-slate-600 dark:text-slate-300 dark:hover:border-blue-500/60 dark:hover:text-blue-300"
                    title="Edit client"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setClientToDelete(client)}
                    className="rounded-md border border-gray-200 p-2 text-red-500 transition-colors hover:border-red-200 hover:text-red-600 dark:border-slate-600 dark:text-red-300 dark:hover:border-red-500/60 dark:hover:text-red-200"
                    title="Archive client"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2 dark:text-slate-100">{client.name}</h3>
              {client.industry && (
                <p className="text-sm text-gray-600 mb-2 dark:text-slate-300">{client.industry}</p>
              )}
              {client.fiscal_year_end && (
                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
                  <Calendar className="h-4 w-4 dark:text-slate-300" />
                  <span>FYE: {client.fiscal_year_end}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => onViewChange('engagements', client.id)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 dark:border-blue-500/40 dark:text-blue-300 dark:hover:bg-blue-500/20"
              >
                View engagements
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface ClientFormProps {
  firmId: string;
  userId: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function ClientForm({ firmId, userId, onClose, onSuccess }: ClientFormProps) {
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [fiscalYearEnd, setFiscalYearEnd] = useState('');
  const [error, setError] = useState('');
  const createClient = useCreateClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await createClient.mutateAsync({
        firmId,
        userId,
        name,
        industry,
        fiscalYearEnd,
      });
      onSuccess(`Client "${name}" created successfully.`);
    } catch (mutationError) {
      if (mutationError instanceof Error) {
        setError(mutationError.message);
      } else {
        setError('Failed to create client. Please try again.');
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md dark:bg-slate-800 dark:text-slate-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4 dark:text-slate-100">Add New Client</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded dark:bg-red-500/10 dark:border-red-500/40 dark:text-red-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Client Name *
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              placeholder="ABC Corporation"
            />
          </div>

          <div>
            <label htmlFor="industry" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Industry
            </label>
            <input
              id="industry"
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              placeholder="Manufacturing, Retail, etc."
            />
          </div>

          <div>
            <label htmlFor="fiscalYearEnd" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Fiscal Year End
            </label>
            <input
              id="fiscalYearEnd"
              type="text"
              value={fiscalYearEnd}
              onChange={(e) => setFiscalYearEnd(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              placeholder="December 31"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors dark:border-slate-600 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createClient.isPending}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              {createClient.isPending ? 'Creating...' : 'Create Client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
