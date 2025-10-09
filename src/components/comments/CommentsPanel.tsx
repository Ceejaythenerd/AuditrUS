import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { MessageSquare, Send, Check } from 'lucide-react';
import { logActivity } from '../../lib/activities';

type Comment = {
  id: string;
  firm_id: string;
  workpaper_id: string;
  author_id: string;
  content: string;
  is_resolved: boolean;
  created_at: string;
  profiles?: { full_name: string } | null;
};

interface CommentsPanelProps {
  workpaperId: string;
  workpaperName: string;
}

export function CommentsPanel({ workpaperId, workpaperName }: CommentsPanelProps) {
  const { profile } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (workpaperId) {
      fetchComments();
    }
  }, [workpaperId]);

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from('comments')
      .select(`
        *,
        profiles:author_id (full_name)
      `)
      .eq('workpaper_id', workpaperId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching comments:', error);
    } else {
      setComments(data || []);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !profile?.firm_id) return;

    setSubmitting(true);

    const { data, error } = await supabase
      .from('comments')
      .insert({
        firm_id: profile.firm_id,
        workpaper_id: workpaperId,
        author_id: profile.id,
        content: newComment.trim(),
        mentions: [],
        is_resolved: false,
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding comment:', error);
    } else {
      await logActivity({
        firmId: profile.firm_id,
        profileId: profile.id,
        actionType: 'comment_added',
        entityType: 'comment',
        entityId: data.id,
        entityName: workpaperName,
      });
      setNewComment('');
      fetchComments();
    }
    setSubmitting(false);
  };

  const toggleResolved = async (comment: Comment) => {
    const { error } = await supabase
      .from('comments')
      .update({ is_resolved: !comment.is_resolved })
      .eq('id', comment.id);

    if (error) {
      console.error('Error updating comment:', error);
    } else {
      fetchComments();
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-900">
            Comments ({comments.filter((c) => !c.is_resolved).length})
          </h3>
        </div>
      </div>

      <div className="p-4 max-h-96 overflow-y-auto">
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                <div className="h-12 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        ) : comments.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No comments yet. Start a discussion!</p>
        ) : (
          <div className="space-y-4">
            {comments.map((comment) => (
              <div
                key={comment.id}
                className={`p-3 rounded-lg ${
                  comment.is_resolved ? 'bg-gray-50 opacity-60' : 'bg-blue-50'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className="text-sm font-medium text-gray-900">
                      {typeof comment.profiles === 'object' && comment.profiles?.full_name}
                    </span>
                    <span className="text-xs text-gray-500 ml-2">
                      {formatTime(comment.created_at)}
                    </span>
                  </div>
                  {comment.author_id === profile?.id && (
                    <button
                      onClick={() => toggleResolved(comment)}
                      className="text-xs text-gray-600 hover:text-gray-900 flex items-center gap-1"
                    >
                      <Check className="h-3 w-3" />
                      {comment.is_resolved ? 'Reopen' : 'Resolve'}
                    </button>
                  )}
                </div>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{comment.content}</p>
                {comment.is_resolved && (
                  <span className="inline-block mt-2 text-xs text-green-600 font-medium">
                    ✓ Resolved
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200">
        <div className="flex gap-2">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            rows={2}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
          <button
            type="submit"
            disabled={!newComment.trim() || submitting}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
