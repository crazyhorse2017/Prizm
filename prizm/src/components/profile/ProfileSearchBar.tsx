import { useEffect, useRef, useState } from 'react';
import { Search, UserCheck, UserPlus } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { UserIdentityBadges } from '../ui/UserIdentityBadges.tsx';

interface SearchUser {
  id: string;
  username: string;
  displayName?: string;
  avatarDataUrl?: string;
  isFriend?: boolean;
  isFollowing?: boolean;
  [key: string]: any;
}

/**
 * Search any Prizm member by @username or display name and open their public profile.
 */
export function ProfileSearchBar({ className = '' }: { className?: string }) {
  const { openUserProfile, badgeRevision } = usePrizm();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const clean = query.trim().replace(/^@/, '');
    if (!clean) {
      setResults([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiClient.searchUsersForDm(clean);
        if (!cancelled && res.ok && Array.isArray(res.data?.users)) {
          setResults(res.data.users as SearchUser[]);
        } else if (!cancelled) {
          setResults([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, badgeRevision]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const pick = (u: SearchUser) => {
    setOpen(false);
    setQuery('');
    setResults([]);
    openUserProfile(u.username);
  };

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div className="relative">
        <Search
          size={14}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none"
        />
        <input
          type="text"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results[0]) {
              e.preventDefault();
              pick(results[0]);
            }
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder="Search members by @username or name..."
          aria-label="Search member profiles"
          className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
        />
      </div>

      {open && query.trim() ? (
        <div className="absolute z-30 left-0 right-0 mt-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl max-h-72 overflow-y-auto">
          {loading && results.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-[var(--text-secondary)]">Searching...</div>
          ) : results.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-[var(--text-secondary)]">
              No members found for &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            results.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => pick(u)}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-[var(--panel)] cursor-pointer border-b border-[var(--border)]/50 last:border-b-0 min-h-10"
              >
                {u.avatarDataUrl ? (
                  <img
                    src={u.avatarDataUrl}
                    alt={u.username}
                    className="w-8 h-8 rounded-[20%] object-cover border border-[var(--border)] shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold shrink-0">
                    {(u.username || '?').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs font-bold text-[var(--text)] truncate">
                      {u.displayName || u.username}
                    </span>
                    <UserIdentityBadges user={u} size={13} crownSize={10} />
                  </div>
                  <div className="text-xs font-mono text-[var(--text-secondary)] truncate">
                    @{u.username}
                  </div>
                </div>
                {u.isFriend ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] shrink-0">
                    <UserCheck size={11} /> Friend
                  </span>
                ) : u.isFollowing ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] shrink-0">
                    <UserPlus size={11} /> Following
                  </span>
                ) : null}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
