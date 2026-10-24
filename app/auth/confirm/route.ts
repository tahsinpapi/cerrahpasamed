import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/safe-redirect';
import { siteOrigin } from '@/lib/supabase/env';

// The link in the confirmation email lands here. Two link styles are supported:
//   ?code=...                      default email template (works in the same browser that signed up)
//   ?token_hash=...&type=email     custom template, works on any device (see README)
const ALLOWED_TYPES: EmailOtpType[] = ['signup', 'email', 'magiclink', 'invite', 'email_change'];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const type = params.get('type') as EmailOtpType | null;
  const origin = siteOrigin(request.nextUrl.origin);

  let failed = true;
  try {
    const supabase = await createClient();
    if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
      const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
      failed = Boolean(error);
    } else if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      failed = Boolean(error);
    }
  } catch (e) {
    console.error('confirm failed:', e instanceof Error ? e.message : e);
  }

  if (failed) return NextResponse.redirect(new URL('/login?error=confirm_failed', origin));
  return NextResponse.redirect(new URL(safeNext(params.get('next')), origin));
}
