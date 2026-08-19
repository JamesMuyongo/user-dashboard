import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';

interface GithubUser {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get('q') || 'followers:>1000';
  const perPage = searchParams.get('per_page') || '12';

  try {
    const response = await axios.get(
      `https://api.github.com/search/users?q=${encodeURIComponent(query)}&per_page=${perPage}&sort=followers`
    );
    return NextResponse.json(response.data.items);
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}
