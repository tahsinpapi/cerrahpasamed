// How the session cookies are set. This app only talks to Supabase from the server,
// so the cookies can be httpOnly: JavaScript in the browser (including any injected script)
// cannot read the tokens. If you ever add a browser-side Supabase client, remove httpOnly.
export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  // Safari refuses Secure cookies on http://localhost, so only require it in production.
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};
