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
  following: number;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const username = searchParams.get('username');

  if (!username) {
    return NextResponse.json(
      { error: 'Username is required' },
      { status: 400 }
    );
  }

  try {
    const response = await axios.get<GithubUser>(
      `https://api.github.com/users/${username}`
    );
    return NextResponse.json(response.data);
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { error: 'User not found' },
      { status: 404 }
    );
  }
}
