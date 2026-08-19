'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

interface Repo { name: string; html_url: string; stargazers_count: number; description?: string; language?: string; }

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

  // Replaced by useQuery: each username receives an independent cache entry.
  /*
  const [repos, setRepos] = useState<Repo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRepos();
  }, [username]);
  */

  const { data: repos = [], isLoading, isError } = useQuery<Repo[]>({
    queryKey: ['repositories', username],
    queryFn: () => fetchRepos(username),
    enabled: Boolean(username),
  });

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '40px 20px' }}>
      <button onClick={() => router.back()} style={{ marginBottom: '20px', padding: '8px 16px', backgroundColor: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>← Back</button>
      
      <h1 style={{ marginBottom: '30px' }}>{username}'s Repositories</h1>

      {isLoading ? (
        <p>Loading repos...</p>
      ) : isError ? (
        <p>Unable to load repositories.</p>
      ) : repos.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {repos.map((repo) => (
            <a key={repo.name} href={repo.html_url} target="_blank" rel="noopener noreferrer" style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '4px', textDecoration: 'none', color: 'inherit', cursor: 'pointer' }} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f9f9f9'; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
              <p style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '600', color: '#007bff' }}>{repo.name}</p>
              {repo.description && <p style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#666' }}>{repo.description}</p>}
              <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#999' }}>
                {repo.language && <span>{repo.language}</span>}
                <span>⭐ {repo.stargazers_count}</span>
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
