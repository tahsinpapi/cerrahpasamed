'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { siteOrigin } from '@/lib/supabase/env';
import { mapAuthError, GENERIC_ERROR, NETWORK_ERROR, isBlockedSignup } from '@/lib/auth-errors';
import { safeNext } from '@/lib/safe-redirect';
import { endSession } from '@/lib/sign-out';
import { normalizeEmail, validateLogin, validateSignup } from '@/lib/validation';
import type { FormState } from '@/lib/types';

function text(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value : '';
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = normalizeEmail(formData.get('email'));
  const password = text(formData.get('password'));
  const next = safeNext(formData.get('next'));

  // Server-side check: the browser check can be skipped by anyone.
  const check = validateLogin({ email, password });
  if (!check.ok) return { fieldErrors: check.errors, email };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: mapAuthError(error), email };
  } catch (e) {
    console.error('login failed:', e instanceof Error ? e.message : e);
    return { error: e instanceof TypeError ? NETWORK_ERROR : GENERIC_ERROR, email };
  }

  redirect(next); // outside try/catch: redirect() works by throwing
}

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = normalizeEmail(formData.get('email'));
  const password = text(formData.get('password'));
  const confirm = text(formData.get('confirm'));

  const check = validateSignup({ email, password, confirm });
  if (!check.ok) return { fieldErrors: check.errors, email };

  let signedIn = false;
  try {
    const supabase = await createClient();
    const requestOrigin = (await headers()).get('origin');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${siteOrigin(requestOrigin)}/auth/confirm` },
    });
    if (error) {
      // Refused by the blocked-emails list (supabase/migrations/0005): say nothing about it and
      // show the normal "check your email" screen. No email is ever sent, so no account appears.
      if (isBlockedSignup(error)) {
        console.warn('signup refused: blocked email');
      } else {
        return { error: mapAuthError(error), email };
      }
    }
    signedIn = Boolean(data?.session);
  } catch (e) {
    console.error('signup failed:', e instanceof Error ? e.message : e);
    return { error: e instanceof TypeError ? NETWORK_ERROR : GENERIC_ERROR, email };
  }

  // Email confirmation switched off in Supabase: the user is already signed in.
  if (signedIn) redirect('/study');

  // Confirmation on (the default). The message is the same whether or not the address
  // was already registered, so nobody can use this form to find out who has an account.
  return {
    message: `We sent a confirmation link to ${email}. Open it to activate your account, then log in.`,
    email,
  };
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect('/login');
}
