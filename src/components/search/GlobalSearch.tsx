import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Search, Building2, FolderOpen, FileText, X } from 'lucide-react';

interface SearchResult {
  id: string;
  type: 'client' | 'engagement' | 'workpaper';
  name: string;
  subtitle?: string;
}

interface GlobalSearchProps {
  onNavigate: (type: string, id: string, secondaryId?: string) => void;
}

export function GlobalSearch({ onNavigate }: GlobalSearchProps) {
  const { profile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const searchDebounce = setTimeout(() => {
      performSearch(query);
    }, 300);

    return () => clearTimeout(searchDebounce);
  }, [query]);

  const performSearch = async (searchQuery: string) => {
    if (!profile?.firm_id) return;

    setLoading(true);
    const searchTerm = `%${searchQuery}%`;

    const [clientsRes, engagementsRes, workpapersRes] = await Promise.all([
      supabase
        .from('clients')
        .select('id, name, industry')
        .eq('firm_id', profile.firm_id)
        .ilike('name', searchTerm)
        .limit(5),

      supabase
        .from('engagements')
        .select('id, name, client_id, clients(name)')
        .eq('firm_id', profile.firm_id)
        .ilike('name', searchTerm)
        .limit(5),

      supabase
        .from('workpapers')
        .select('id, title, reference, engagement_id, engagements(name)')
        .eq('firm_id', profile.firm_id)
        .or(`title.ilike.${searchTerm},reference.ilike.${searchTerm}`)
        .limit(5),
    ]);

    const searchResults: SearchResult[] = [];

    if (clientsRes.data) {
      searchResults.push(
        ...clientsRes.data.map((client) => ({
          id: client.id,
          type: 'client' as const,
          name: client.name,
          subtitle: client.industry || undefined,
        }))
      );
    }

    if (engagementsRes.data) {
      searchResults.push(
        ...engagementsRes.data.map((engagement: any) => ({
          id: engagement.id,
          type: 'engagement' as const,
          name: engagement.name,
          subtitle: engagement.clients?.name ?? undefined,
        }))
      );
    }

    if (workpapersRes.data) {
      searchResults.push(
        ...workpapersRes.data.map((workpaper: any) => ({
          id: workpaper.id,
          type: 'workpaper' as const,
          name: `${workpaper.reference} - ${workpaper.title}`,
          subtitle: workpaper.engagements?.name ?? undefined,
        }))
      );
    }

    setResults(searchResults);
    setLoading(false);
  };

  const handleSelect = (result: SearchResult) => {
    if (result.type === 'client') {
      onNavigate('engagements', result.id);
    } else if (result.type === 'engagement') {
      onNavigate('workpapers', result.id);
    } else if (result.type === 'workpaper') {
      onNavigate('workpapers', result.id);
    }
    setIsOpen(false);
    setQuery('');
    setResults([]);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'client':
        return Building2;
      case 'engagement':
        return FolderOpen;
      case 'workpaper':
        return FileText;
      default:
        return FileText;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'client':
        return 'Client';
      case 'engagement':
        return 'Engagement';
      case 'workpaper':
        return 'Workpaper';
      default:
        return '';
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="group flex items-center gap-3 rounded-full border border-gray-200 bg-white/70 px-4 py-2 text-sm text-gray-600 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-400 hover:bg-white hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-blue-500/60 dark:hover:bg-slate-800 dark:hover:text-slate-100"
      >
        <Search className="h-5 w-5 text-gray-500 transition-colors group-hover:text-blue-500 dark:text-slate-400 dark:group-hover:text-blue-400" />
        <span className="hidden md:inline whitespace-nowrap">Search clients, engagements, or workpapers</span>
        <span className="md:hidden">Search</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/70 pt-20 backdrop-blur">
          <div
            ref={searchRef}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-gray-200/60 bg-white shadow-2xl transition-all dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3 border-b border-gray-200/70 bg-gray-50/80 px-5 py-4 dark:border-slate-700 dark:bg-slate-900/70">
              <Search className="h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clients, engagements, workpapers..."
                className="flex-1 text-base bg-transparent text-gray-900 outline-none placeholder:text-gray-400 dark:text-slate-100"
                autoFocus
              />
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-1.5 transition-colors hover:bg-gray-200/80 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5 text-gray-400 dark:text-slate-400" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto bg-white dark:bg-slate-900">
              {loading ? (
                <div className="p-8 text-center text-gray-500 dark:text-slate-400">Searching...</div>
              ) : results.length === 0 && query.trim().length >= 2 ? (
                <div className="p-8 text-center text-gray-500 dark:text-slate-400">No results found</div>
              ) : results.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-sm dark:text-slate-500">
                  Start typing to search across clients, engagements, and workpapers
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-slate-800">
                  {results.map((result) => {
                    const Icon = getIcon(result.type);
                    return (
                      <button
                        key={`${result.type}-${result.id}`}
                        onClick={() => handleSelect(result)}
                        className="flex w-full items-center gap-3 bg-white p-4 text-left transition-colors hover:bg-blue-50/70 dark:bg-slate-900 dark:hover:bg-slate-800"
                      >
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-500/20">
                          <Icon className="h-5 w-5 text-blue-600 dark:text-blue-300" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-medium text-gray-900 dark:text-slate-100">{result.name}</p>
                            <span className="rounded px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300">
                              {getTypeLabel(result.type)}
                            </span>
                          </div>
                          {result.subtitle && (
                            <p className="truncate text-xs text-gray-500 dark:text-slate-400">{result.subtitle}</p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-5 py-3 text-xs text-gray-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
              <span>Press ESC to close</span>
              <span>Search is available from the top bar</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
