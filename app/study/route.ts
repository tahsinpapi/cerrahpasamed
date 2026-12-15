import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { readPrivate } from '@/lib/study/files';
import { getEdition, privatePrefix } from '@/lib/edition';

export const dynamic = 'force-dynamic';

// The members-only study page. It is read from the private folder and only handed out
// to a signed-in user (proxy.ts redirects visitors first; this is the second lock).
// Everyone is on the leaderboard, so a nickname has to be chosen before the first visit.
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse('Please log in.', { status: 401, headers: { 'cache-control': 'private, no-store' } });

  const supabase = await createClient();
  const { data: profile, error } = await supabase.from('profiles').select('display_name').eq('id', user.id).maybeSingle();
  if (error) {
    // A database hiccup must not lock people out of studying: log it and let them in.
    console.error('nickname check failed:', error.code, error.message);
  } else if (!profile?.display_name) {
    const to = request.nextUrl.clone();
    to.pathname = '/account';
    to.search = '?welcome=1';
    return NextResponse.redirect(to);
  }

  const file = await readPrivate([...privatePrefix(await getEdition()), 'study.html']);
  if (!file) return new NextResponse('Study page not found. Did the private/ folder get deployed?', { status: 500 });

  return new NextResponse(new TextDecoder().decode(file.body), {
    headers: { 'content-type': file.type, 'cache-control': 'private, no-store' },
  });
}
