'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

interface GithubUser {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
  followers?: number;
  public_repos?: number;
}

// Keep the default listing in one place so clearing or resetting the search behaves the same way.
const DEFAULT_QUERY = 'followers:>1000';
const SEARCH_DEBOUNCE_MS = 400;

// The browser talks to our local API route, which keeps the GitHub request out of the component.
const fetchUsers = async (query: string): Promise<GithubUser[]> => {
  const res = await fetch(`/api/users?q=${encodeURIComponent(query)}`);

  if (!res.ok) {
    throw new Error('Failed to fetch users');
  }

  return res.json();
};

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState(DEFAULT_QUERY);

  // Wait until typing pauses before searching, and cancel stale timers as the user keeps typing.
  useEffect(() => {
    const trimmedSearch = search.trim();

    if (!trimmedSearch) {
      setQuery(DEFAULT_QUERY);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setQuery(trimmedSearch);
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [search]);

  // TanStack Query caches each search separately and provides the loading and error states.
  const { data: users = [], isLoading, isError } = useQuery<GithubUser[]>({
    queryKey: ['users', query],
    queryFn: () => fetchUsers(query),
  });

  // Submitting the form searches immediately instead of waiting for the debounce delay.
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSearch = search.trim();
    if (trimmedSearch) setQuery(trimmedSearch);
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-16">
      <header className="mb-10 max-w-3xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">
          Directory
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
          Find GitHub users
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-600">
          Find users and their repos.
        </p>
      </header>

      {/* The form stacks on narrow screens and becomes a horizontal search bar at the sm breakpoint. */}
      <form onSubmit={handleSearch} className="mb-10 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/85 p-3 shadow-xs backdrop-blur sm:flex-row">
        <input
          type="text"
          value={search}
          onChange={(e) => {
            const value = e.target.value;
            setSearch(value);
          }}
          placeholder="Search by name...e.g izukanji"
          aria-label="Search GitHub users"
          className="min-w-0 flex-1 rounded-xl border border-transparent bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-xl bg-slate-950 px-6 py-3 font-semibold text-white transition hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Search
        </button>
        {search && (
          <button
            type="button"
            onClick={() => { setSearch(''); setQuery(DEFAULT_QUERY); }}
            className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-600 transition hover:border-slate-400 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200"
          >
            Reset
          </button>
        )}
      </form>

      {isLoading ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-10 text-center text-slate-500">Loading users...</p>
      ) : isError ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700">Unable to load users.</p>
      ) : (
        // Responsive grid: cards move from one column to four as more screen width becomes available.
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {users.map((user) => (
            <button
              key={user.id}
              type="button"
              onClick={() => router.push(`/user/${user.login}`)}
              // The group and hover utilities lift the card visually and tint its avatar ring together.
              className="group flex min-h-52 flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition duration-200 hover:border-sky-300 hover:shadow-lg hover:shadow-sky-950/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-200"
            >
              <img src={user.avatar_url} alt={user.login} className="mb-5 size-16 rounded-2xl ring-4 ring-slate-100 transition group-hover:ring-sky-100" />
              <h2 className="w-full truncate text-lg font-bold text-slate-950">{user.login}</h2>
              <p className="mt-auto pt-3 text-sm text-slate-500">
                {user.followers?.toLocaleString() ?? '—'} followers <span className="px-1 text-sky-500">•</span> {user.public_repos?.toLocaleString() ?? '—'} repos
              </p>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}