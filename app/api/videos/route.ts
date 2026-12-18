import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { VIDEOS } from '@/lib/study/videos';

// The video list for the Videos tab on the study page. Members only.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  return NextResponse.json({ videos: VIDEOS }, { headers: { 'cache-control': 'private, no-store' } });
}
