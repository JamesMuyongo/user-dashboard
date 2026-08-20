'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

interface Repo { name: string; html_url: string; stargazers_count: number; description?: string; language?: string; }

// Repositories are fetched through the local route so the page only owns display and navigation.
const fetchRepos = async (username: string): Promise<Repo[]> => {
  const res = await fetch(`/api/repos?username=${username}`);

  if (!res.ok) {
    throw new Error('Failed to fetch repositories');
  }

  return res.json();
};

export default function UserPage() {
  const params = useParams();
  const router = useRouter();
  const username = params.username as string;

  // each username has an independent cache entry.
  /*
  const [repos, setRepos] = useState<Repo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRepos();
  }, [username]);
  */

  // The username is part of the key, so each profile gets its own cached repository list.
  const { data: repos = [], isLoading, isError } = useQuery<Repo[]>({
    queryKey: ['repositories', username],
    queryFn: () => fetchRepos(username),
    enabled: Boolean(username),
  });

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '40px 20px' }}>
      {/* Go back to the previous page, preserving the user's search or browsing context. */}
      <button onClick={() => router.back()} style={{ marginBottom: '20px', padding: '8px 16px', backgroundColor: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>← Back</button>
      
      <h1 style={{ marginBottom: '30px' }}>{username}'s Repositories</h1>

      {isLoading ? (
        <p>Loading repos...</p>
      ) : isError ? (
        <p>Unable to load repositories.</p>
      ) : repos.length > 0 ? (
        // Three columns on large screens keep the repository list compact without making cards too narrow.
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {repos.map((repo) => (
            // Each card links directly to the repository and opens it in a separate tab.
            <a
              key={repo.name}
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-slate-200 bg-white p-5 no-underline shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
            >
              <p className="mb-2 truncate text-lg font-semibold text-sky-700">{repo.name}</p>
              {repo.description && <p className="mb-4 line-clamp-3 text-sm leading-6 text-slate-600">{repo.description}</p>}
              <div className="flex gap-4 text-sm text-slate-500">
                {repo.language && <span>{repo.language}</span>}
                <span>{repo.stargazers_count.toLocaleString()} stars</span>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <p>No repos found</p>
      )}
    </div>
  );
}
