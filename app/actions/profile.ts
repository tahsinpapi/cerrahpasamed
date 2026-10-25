'use server';

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { GENERIC_ERROR } from '@/lib/auth-errors';
import { normalizeNickname, validateNickname } from '@/lib/nickname';
import { createClient } from '@/lib/supabase/server';

export type ProfileState = { error?: string; message?: string; nickname?: string };

// Every account has a nickname and appears on the leaderboard, so the nickname is required.
export async function saveProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const nickname = normalizeNickname(formData.get('nickname'));
  const firstTime = formData.get('first') === '1'; // only decides where to go afterwards
  const keep = { nickname };

  if (!nickname) return { error: 'Choose a nickname. It is how you appear on the leaderboard.', ...keep };
  const problem = validateNickname(nickname);
  if (problem) return { error: problem, ...keep };

  try {
    const supabase = await createClient();
    const { error } = await supabase.from('profiles').update({ display_name: nickname }).eq('id', user.id);
    if (error) {
      if (error.code === '23505') return { error: 'That nickname is already taken. Try another one.', ...keep };
      if (error.code === '23514') return { error: 'That nickname is not allowed. Try another one.', ...keep };
      console.error('profile update failed:', error.code, error.message);
      return { error: GENERIC_ERROR, ...keep };
    }
  } catch (e) {
    console.error('profile update failed:', e instanceof Error ? e.message : e);
    return { error: GENERIC_ERROR, ...keep };
  }

  if (firstTime) redirect('/study'); // outside try/catch: redirect() works by throwing
  return { message: 'Saved.', ...keep };
}
