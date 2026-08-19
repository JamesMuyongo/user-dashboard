'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

interface GithubUser {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
  followers: number;
  public_repos: number;
}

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
  const [query, setQuery] = useState('followers:>1000');

  // Replaced by useQuery: it now owns data, caching, loading, and errors.
  /*
  const [users, setUsers] = useState<GithubUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers('followers:>1000');
  }, []);
  */

  const { data: users = [], isLoading, isError } = useQuery<GithubUser[]>({
    queryKey: ['users', query],
    queryFn: () => fetchUsers(query),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) setQuery(search.trim());
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
      <h1>GitHub Users</h1>

      <form onSubmit={handleSearch} style={{ marginBottom: '30px', display: 'flex', gap: '10px' }}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search users..."
          style={{ flex: 1, padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
        />
        <button type="submit" disabled={isLoading} style={{ padding: '8px 16px', backgroundColor: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Search
        </button>
        {search && <button type="button" onClick={() => { setSearch(''); setQuery('followers:>1000'); }} style={{ padding: '8px 16px', backgroundColor: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Reset</button>}
      </form>

      {isLoading ? (
        <p>Loading...</p>
      ) : isError ? (
        <p>Unable to load users.</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
          {users.map((user) => (
            <div key={user.id} onClick={() => router.push(`/user/${user.login}`)} style={{ border: '1px solid #ddd', padding: '16px', borderRadius: '4px', cursor: 'pointer' }} onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#007bff'; e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)'; }} onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#ddd'; e.currentTarget.style.boxShadow = 'none'; }}>
              <img src={user.avatar_url} alt={user.login} style={{ width: '60px', height: '60px', borderRadius: '50%', marginBottom: '8px' }} />
              <h3 style={{ fontSize: '16px', margin: '8px 0' }}>{user.login}</h3>
              <p style={{ fontSize: '12px', color: '#666', margin: 0 }}>{user.followers} followers • {user.public_repos} repos</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}