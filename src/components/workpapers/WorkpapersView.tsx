import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, FileText, CheckCircle, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import { Database } from '../../lib/database.types';
import { WorkpaperEditor } from './WorkpaperEditor';
import { useUpdateWorkpaperMeta, useDeleteWorkpaper } from '../../lib/hooks/workpapers';

type Workpaper = Database['public']['Tables']['workpapers']['Row'];

interface WorkpapersViewProps {
  engagementId?: string;
}

interface WorkpaperEditFormProps {
  workpaper: Workpaper;
  onClose: () => void;
  onSubmit: (values: { reference: string; title: string }) => Promise<void>;
  isSubmitting: boolean;
}

function WorkpaperEditForm({ workpaper, onClose, onSubmit, isSubmitting }: WorkpaperEditFormProps) {
  const [reference, setReference] = useState(workpaper.reference);
  const [title, setTitle] = useState(workpaper.title);
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    try {
      await onSubmit({ reference, title });
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : 'Something went wrong while saving. Please try again.'
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md dark:bg-slate-800 dark:text-slate-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4 dark:text-slate-100">Edit Workpaper</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded dark:bg-red-500/10 dark:border-red-500/40 dark:text-red-200">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="edit-workpaper-reference" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Reference Code *
            </label>
            <input
              id="edit-workpaper-reference"
              type="text"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="edit-workpaper-title" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Title *
            </label>
            <input
              id="edit-workpaper-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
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
              disabled={isSubmitting}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteWorkpaperDialogProps {
  workpaper: Workpaper;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isLoading: boolean;
}

function DeleteWorkpaperDialog({ workpaper, onClose, onConfirm, isLoading }: DeleteWorkpaperDialogProps) {
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setError('');
    try {
      await onConfirm();
    } catch (confirmationError) {
      setError(
        confirmationError instanceof Error
          ? confirmationError.message
          : 'Failed to delete workpaper. Please try again.'
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md dark:bg-slate-800 dark:text-slate-100">
        <div className="flex items-center gap-3 text-red-600 dark:text-red-300 mb-4">
          <AlertTriangle className="h-6 w-6" />
          <h2 className="text-lg font-semibold">Delete workpaper</h2>
        </div>
        <p className="text-sm text-gray-600 dark:text-slate-300 mb-4">
          Are you sure you want to delete <span className="font-semibold text-gray-900 dark:text-slate-100">{workpaper.title}</span>? This action cannot be undone.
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
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors dark:border-slate-600 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Deleting...' : 'Delete workpaper'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function WorkpapersView({ engagementId }: WorkpapersViewProps) {
  const { profile } = useAuth();
  const [workpapers, setWorkpapers] = useState<Workpaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedWorkpaper, setSelectedWorkpaper] = useState<Workpaper | null>(null);
  const [editingWorkpaper, setEditingWorkpaper] = useState<Workpaper | null>(null);
  const [workpaperToDelete, setWorkpaperToDelete] = useState<Workpaper | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const updateWorkpaperMeta = useUpdateWorkpaperMeta();
  const deleteWorkpaper = useDeleteWorkpaper();

  useEffect(() => {
    if (profile?.firm_id && engagementId) {
      fetchWorkpapers();
    }
  }, [profile, engagementId]);

  const fetchWorkpapers = async () => {
    if (!profile?.firm_id || !engagementId) return;

    const { data, error } = await supabase
      .from('workpapers')
      .select('*')
      .eq('firm_id', profile.firm_id)
      .eq('engagement_id', engagementId)
      .order('reference');

    if (error) {
      console.error('Error fetching workpapers:', error);
    } else {
      setWorkpapers(data || []);
    }
    setLoading(false);
  };

  if (selectedWorkpaper) {
    return (
      <WorkpaperEditor
        workpaper={selectedWorkpaper}
        onClose={() => {
          setSelectedWorkpaper(null);
          fetchWorkpapers();
        }}
      />
    );
  }

  const dismissFeedbackAfterDelay = () => {
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleWorkpaperMetaUpdate = async (workpaper: Workpaper, updates: { reference: string; title: string }) => {
    if (!profile?.firm_id || !engagementId || !profile.id) {
      throw new Error('Missing context for updating workpaper.');
    }

    try {
      await updateWorkpaperMeta.mutateAsync({
        firmId: profile.firm_id,
        engagementId,
        workpaperId: workpaper.id,
        profileId: profile.id,
        reference: updates.reference,
        title: updates.title,
      });
      await fetchWorkpapers();
      setFeedback({ type: 'success', message: `Workpaper "${updates.title}" updated successfully.` });
      dismissFeedbackAfterDelay();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update workpaper. Please try again.';
      setFeedback({ type: 'error', message });
      dismissFeedbackAfterDelay();
      throw error;
    }
  };

  const handleWorkpaperDelete = async (workpaper: Workpaper) => {
    if (!profile?.firm_id || !engagementId || !profile.id) {
      throw new Error('Missing context for deleting workpaper.');
    }

    try {
      await deleteWorkpaper.mutateAsync({
        firmId: profile.firm_id,
        engagementId,
        workpaperId: workpaper.id,
        profileId: profile.id,
        workpaperTitle: workpaper.title,
      });
      await fetchWorkpapers();
      setFeedback({ type: 'success', message: `Workpaper "${workpaper.title}" deleted.` });
      dismissFeedbackAfterDelay();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete workpaper. Please try again.';
      setFeedback({ type: 'error', message });
      dismissFeedbackAfterDelay();
      throw error;
    }
  };

  if (!engagementId) {
    return (
      <div className="p-8 bg-slate-100 dark:bg-slate-900 dark:text-slate-100 min-h-full">
        <div className="bg-white rounded-lg shadow p-12 text-center dark:bg-slate-800 dark:text-slate-100">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4 dark:text-slate-500" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2 dark:text-slate-100">No Engagement Selected</h3>
          <p className="text-gray-600 dark:text-slate-300">Select an engagement to view workpapers</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-slate-100 dark:bg-slate-900 dark:text-slate-100 min-h-full">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-slate-100">Workpapers</h1>
          <p className="text-gray-600 mt-2 dark:text-slate-300">Engagement documentation and procedures</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors dark:bg-blue-500 dark:hover:bg-blue-600"
        >
          <Plus className="h-5 w-5" />
          New Workpaper
        </button>
      </div>

      {showForm && (
        <WorkpaperForm
          firmId={profile?.firm_id!}
          engagementId={engagementId}
          preparedBy={profile?.id!}
          onClose={() => setShowForm(false)}
          onSuccess={() => {
            setShowForm(false);
            fetchWorkpapers();
          }}
        />
      )}

      {feedback && (
        <div
          className={`mb-6 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-green-200 bg-green-50 text-green-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {editingWorkpaper && profile?.firm_id && profile.id && engagementId && (
        <WorkpaperEditForm
          workpaper={editingWorkpaper}
          isSubmitting={updateWorkpaperMeta.isPending}
          onClose={() => setEditingWorkpaper(null)}
          onSubmit={async (values) => {
            await handleWorkpaperMetaUpdate(editingWorkpaper, values);
            setEditingWorkpaper(null);
          }}
        />
      )}

      {workpaperToDelete && profile?.firm_id && profile.id && engagementId && (
        <DeleteWorkpaperDialog
          workpaper={workpaperToDelete}
          isLoading={deleteWorkpaper.isPending}
          onClose={() => setWorkpaperToDelete(null)}
          onConfirm={async () => {
            await handleWorkpaperDelete(workpaperToDelete);
            setWorkpaperToDelete(null);
          }}
        />
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-lg shadow p-6 animate-pulse dark:bg-slate-800">
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-4 dark:bg-slate-700"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 dark:bg-slate-700"></div>
            </div>
          ))}
        </div>
      ) : workpapers.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center dark:bg-slate-800">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4 dark:text-slate-500" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2 dark:text-slate-100">No workpapers yet</h3>
          <p className="text-gray-600 mb-6 dark:text-slate-300">Create your first workpaper to get started</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <Plus className="h-5 w-5" />
            New Workpaper
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workpapers.map((workpaper) => (
            <div
              key={workpaper.id}
              className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 cursor-pointer dark:bg-slate-800 dark:hover:shadow-slate-900/50"
              onClick={() => setSelectedWorkpaper(workpaper)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center dark:bg-blue-500/20">
                  <FileText className="h-6 w-6 text-blue-600 dark:text-blue-300" />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setEditingWorkpaper(workpaper);
                    }}
                    className="rounded-md border border-gray-200 p-2 text-gray-500 transition-colors hover:border-blue-200 hover:text-blue-600 dark:border-slate-600 dark:text-slate-300 dark:hover:border-blue-500/60 dark:hover:text-blue-300"
                    title="Edit workpaper"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setWorkpaperToDelete(workpaper);
                    }}
                    className="rounded-md border border-gray-200 p-2 text-red-500 transition-colors hover:border-red-200 hover:text-red-600 dark:border-slate-600 dark:text-red-300 dark:hover:border-red-500/60 dark:hover:text-red-200"
                    title="Delete workpaper"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
                  {workpaper.title}
                </h3>
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                    workpaper.status === 'draft'
                      ? 'bg-gray-100 text-gray-800 dark:bg-slate-700/60 dark:text-slate-200'
                      : workpaper.status === 'prepared'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-200'
                        : workpaper.status === 'in_review'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                          : workpaper.status === 'changes_requested'
                            ? 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-200'
                            : 'bg-green-100 text-green-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                  }`}
                >
                  {workpaper.status
                    .split('_')
                    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(' ')}
                </span>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-slate-400">
                {workpaper.hours_spent > 0 && (
                  <div className="flex items-center gap-1">
                    <CheckCircle className="h-4 w-4" />
                    <span>{workpaper.hours_spent}h</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface WorkpaperFormProps {
  firmId: string;
  engagementId: string;
  preparedBy: string;
  onClose: () => void;
  onSuccess: () => void;
}

function WorkpaperForm({ firmId, engagementId, preparedBy, onClose, onSuccess }: WorkpaperFormProps) {
  const [reference, setReference] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error: insertError } = await supabase
      .from('workpapers')
      .insert({
        firm_id: firmId,
        engagement_id: engagementId,
        reference,
        title,
        prepared_by: preparedBy,
        content: { blocks: [] },
      });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
    } else {
      onSuccess();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md dark:bg-slate-800 dark:text-slate-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4 dark:text-slate-100">Create New Workpaper</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded dark:bg-red-500/10 dark:border-red-500/40 dark:text-red-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reference" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Reference Code *
            </label>
            <input
              id="reference"
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              placeholder="A-1, B-2, etc."
            />
          </div>

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1 dark:text-slate-200">
              Title *
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              placeholder="Cash Confirmation"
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
              disabled={loading}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              {loading ? 'Creating...' : 'Create Workpaper'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
