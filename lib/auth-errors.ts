// Turns Supabase Auth errors into messages that are safe and useful to show.
// Wrong password and unknown email deliberately look the same (no account enumeration).

export type AuthLikeError = { code?: string; message?: string; status?: number; name?: string };

export const NETWORK_ERROR = 'Could not reach the server. Check your connection and try again.';
export const GENERIC_ERROR = 'Something went wrong. Please try again.';

// A sign-up refused by the database trigger behind the blocked-emails list (supabase/migrations/0005).
// The sign-up form treats it as a normal sign-up, so a blocked person is told nothing.
export function isBlockedSignup(err: AuthLikeError): boolean {
  const message = (err.message ?? '').toLowerCase();
  return message.includes('database error saving new user') || message.includes('blocked email');
}

export function mapAuthError(err: AuthLikeError): string {
  const code = err.code ?? '';
  const message = (err.message ?? '').toLowerCase();
  const status = err.status ?? 0;

  // A banned account (blocked-emails list or a dashboard ban) gets the same answer as a wrong
  // password, so the person is not told they were banned.
  if (code === 'invalid_credentials' || code === 'user_banned' || message.includes('invalid login credentials')) {
    return 'Incorrect email or password.';
  }
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return 'Please confirm your email first. Check your inbox for the link we sent.';
  }
  if (code === 'user_already_exists' || code === 'email_exists' || message.includes('already registered')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (code === 'weak_password') {
    return 'That password is too weak. Use a longer one with letters and numbers.';
  }
  if (
    status === 429 ||
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    message.includes('rate limit')
  ) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (code === 'signup_disabled' || code === 'email_provider_disabled') {
    return 'Sign-ups are currently turned off.';
  }
  if (code === 'email_address_invalid') {
    return 'That email address is not accepted. Try a different one.';
  }
  if (code === 'email_address_not_authorized') {
    // Supabase's free built-in email sender only delivers to people on your project team.
    return 'Confirmation emails cannot be sent to this address yet. While testing, use the email you registered on Supabase with, or set up your own email sender (SMTP).';
  }
  if (code === 'invalid_api_key' || code === 'bad_jwt' || status === 401 || message.includes('invalid api key')) {
    return 'The site is not connected to Supabase correctly. Check the key in .env.local, then restart the site.';
  }
  // A network failure is reported by supabase-js as status 0 (not "no status at all").
  if (err.name === 'AuthRetryableFetchError' || err.status === 0 || status >= 500) {
    return NETWORK_ERROR;
  }
  // Unknown error: the visitor gets a generic message, the developer gets the details in the
  // terminal that runs the site (never shown in the browser).
  console.error('[auth] unmapped Supabase error:', { code: err.code, status: err.status, name: err.name, message: err.message });
  return GENERIC_ERROR;
}
