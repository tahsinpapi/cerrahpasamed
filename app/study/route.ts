import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { readPrivate } from '@/lib/study/files';

export const dynamic = 'force-dynamic';

// The members-only study page. It is read from the private folder and only handed out
// to a signed-in user (proxy.ts redirects visitors first; this is the second lock).
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new NextResponse('Please log in.', { status: 401, headers: { 'cache-control': 'private, no-store' } });

  const file = await readPrivate(['study.html']);
  if (!file) return new NextResponse('Study page not found. Did the private/ folder get deployed?', { status: 500 });

  return new NextResponse(new TextDecoder().decode(file.body), {
    headers: { 'content-type': file.type, 'cache-control': 'private, no-store' },
  });
}
