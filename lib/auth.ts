import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type CurrentUser = { id: string; email: string | null };

// Who is signed in? The token is verified, not just read from the cookie.
// cache() makes the navbar and the page share one check per request.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    const sub = data?.claims?.sub;
    if (error || !sub) return null;
    const email = (data.claims as { email?: unknown }).email;
    return { id: sub, email: typeof email === 'string' ? email : null };
  } catch (e) {
    console.error('getCurrentUser failed:', e instanceof Error ? e.message : e);
    return null;
  }
});

// Put this at the top of every protected page. proxy.ts already redirects,
// this is the second lock, right next to the data.
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}
