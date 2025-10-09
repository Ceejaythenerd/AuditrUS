import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import {
  ArrowLeft,
  Save,
  Bold,
  Italic,
  List,
  CheckSquare,
  MessageSquare
} from 'lucide-react';
import { Database } from '../../lib/database.types';
import { CommentsPanel } from '../comments/CommentsPanel';

type Workpaper = Database['public']['Tables']['workpapers']['Row'];

interface WorkpaperEditorProps {
  workpaper: Workpaper;
  onClose: () => void;
}

export function WorkpaperEditor({ workpaper, onClose }: WorkpaperEditorProps) {
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [status, setStatus] = useState(workpaper.status);
  const [commentCount, setCommentCount] = useState(0);

  useEffect(() => {
    const contentData = workpaper.content as any;
    if (contentData?.text) {
      setContent(contentData.text);
    }
    fetchCommentCount();
  }, [workpaper]);

  const fetchCommentCount = async () => {
    const { count } = await supabase
      .from('comments')
      .select('*', { count: 'exact', head: true })
      .eq('workpaper_id', workpaper.id)
      .eq('is_resolved', false);

    setCommentCount(count || 0);
  };

  const handleSave = async () => {
    setSaving(true);

    await supabase
      .from('workpapers')
      .update({
        content: { text: content },
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', workpaper.id);

    setSaving(false);
  };

  const insertFormatting = (before: string, after: string = '') => {
    const textarea = document.getElementById('content-editor') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    const newContent =
      content.substring(0, start) +
      before +
      selectedText +
      after +
      content.substring(end);

    setContent(newContent);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + before.length,
        start + before.length + selectedText.length
      );
    }, 0);
  };

  return (
    <div className="fixed inset-0 bg-white dark:bg-slate-900 dark:text-slate-100 z-50 flex flex-col">
      <div className="border-b border-gray-200 bg-white dark:bg-slate-800 dark:border-slate-700">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onClose}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors dark:text-slate-300 dark:hover:text-slate-100"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Back</span>
            </button>
            <div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-500 dark:text-slate-400">
                  {workpaper.reference}
                </span>
                <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100">{workpaper.title}</h1>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="draft">Draft</option>
              <option value="prepared">Prepared</option>
              <option value="in_review">In Review</option>
              <option value="changes_requested">Changes Requested</option>
              <option value="approved">Approved</option>
            </select>

            <button
              onClick={() => setShowComments(!showComments)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors dark:border-slate-600 dark:hover:bg-slate-700"
            >
              <MessageSquare className="h-5 w-5" />
              <span>{commentCount}</span>
            </button>

            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <Save className="h-5 w-5" />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          </div>
        </div>

        <div className="border-t border-gray-200 px-4 py-2 flex items-center gap-2 bg-gray-50 dark:bg-slate-800 dark:border-slate-700">
          <button
            onClick={() => insertFormatting('**', '**')}
            className="p-2 hover:bg-gray-200 rounded transition-colors dark:hover:bg-slate-700"
            title="Bold"
          >
            <Bold className="h-4 w-4" />
          </button>
          <button
            onClick={() => insertFormatting('*', '*')}
            className="p-2 hover:bg-gray-200 rounded transition-colors dark:hover:bg-slate-700"
            title="Italic"
          >
            <Italic className="h-4 w-4" />
          </button>
          <div className="w-px h-6 bg-gray-300 dark:bg-slate-600"></div>
          <button
            onClick={() => insertFormatting('- ')}
            className="p-2 hover:bg-gray-200 rounded transition-colors dark:hover:bg-slate-700"
            title="Bullet List"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            onClick={() => insertFormatting('✓ ')}
            className="p-2 hover:bg-gray-200 rounded transition-colors dark:hover:bg-slate-700"
            title="Tickmark"
          >
            <CheckSquare className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className={`flex-1 overflow-y-auto ${showComments ? 'border-r border-gray-200 dark:border-slate-700' : ''}`}>
          <div className="max-w-4xl mx-auto p-8">
            <div className="bg-white dark:bg-slate-900">
              <textarea
                id="content-editor"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full min-h-[600px] p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm bg-white dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100"
                placeholder="Start writing your workpaper content here...

Formatting tips:
- **bold text**
- *italic text*
- ✓ Confirmed
- ❓ Query
- 📌 Reviewed"
              />
            </div>
          </div>
        </div>

        {showComments && (
          <div className="w-96 overflow-y-auto p-4 bg-white dark:bg-slate-900">
            <CommentsPanel workpaperId={workpaper.id} workpaperName={workpaper.title} />
          </div>
        )}
      </div>
    </div>
  );
}
