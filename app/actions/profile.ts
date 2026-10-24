'use server';

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { GENERIC_ERROR } from '@/lib/auth-errors';
import { normalizeNickname, validateNickname } from '@/lib/nickname';
import { createClient } from '@/lib/supabase/server';

export type ProfileState = { error?: string; message?: string; nickname?: string; optIn?: boolean };

export async function saveProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const nickname = normalizeNickname(formData.get('nickname'));
  const optIn = formData.get('optin') === 'on';
  const keep = { nickname, optIn };

  const problem = validateNickname(nickname);
  if (problem) return { error: problem, ...keep };
  if (optIn && !nickname) return { error: 'Choose a nickname to appear on the leaderboard.', ...keep };

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: nickname || null, leaderboard_opt_in: optIn && nickname !== '' })
      .eq('id', user.id);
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

  return { message: optIn ? 'Saved. You are on the leaderboard.' : 'Saved.', ...keep };
}
