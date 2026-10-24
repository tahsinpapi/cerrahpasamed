import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';

// Ends the session. If Supabase cannot be reached, the cookies are still removed from this
// browser, so "Log out" always works from the user's point of view.
export async function endSession(): Promise<void> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  } catch (e) {
    console.error('signOut failed:', e instanceof Error ? e.message : e);
    const store = await cookies();
    store
      .getAll()
      .filter((c) => c.name.startsWith('sb-'))
      .forEach((c) => store.delete(c.name));
  }
}
