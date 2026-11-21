import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { safeNext } from '../safe-redirect';
import { cookieOptions } from './cookie-options';
import { supabaseEnv } from './env';

// ROUTER CONFIGURATION
// Deny by default: every page needs a signed-in user unless it is listed here.
const PUBLIC_PATHS = new Set(['/login', '/signup']);
const PUBLIC_PREFIXES = ['/auth/']; // email-confirmation route
// Signed-in users have no reason to see these, so they are sent on to the app.
const GUEST_ONLY_PATHS = new Set(['/login', '/signup']);

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname) || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

// A redirect must carry any session cookies that were just refreshed.
function redirectKeepingCookies(url: string | URL, from: NextResponse): NextResponse {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

// Lecture videos: a video player asks for many small byte ranges of the same file, and checking the
// session with Supabase on every one of them made videos slow to start. For .mp4 files under
// /videos/ a session cookie only has to be present (not verified). Every page that lists the videos
// still checks the session properly.
function isVideoFile(pathname: string): boolean {
  return pathname.startsWith('/videos/') && pathname.endsWith('.mp4');
}
function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token') && c.value.length > 0);
}

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  if (isVideoFile(request.nextUrl.pathname)) {
    if (hasSessionCookie(request)) return NextResponse.next();
    const to = request.nextUrl.clone();
    to.pathname = '/login';
    to.search = '';
    return NextResponse.redirect(to);
  }

  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Do not put other code between createServerClient and this call.
  // getClaims() verifies the token (it never trusts the cookie blindly) and refreshes it when needed.
  let signedIn = false;
  try {
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims?.sub);
  } catch {
    signedIn = false; // Supabase unreachable: fail closed, treat as signed out.
  }

  const pathname = request.nextUrl.pathname.replace(/\/+$/, '') || '/';

  if (!signedIn && !isPublic(pathname)) {
    const to = request.nextUrl.clone();
    to.pathname = '/login';
    to.search = '';
    to.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
    return redirectKeepingCookies(to.toString(), response);
  }

  if (signedIn && GUEST_ONLY_PATHS.has(pathname)) {
    const dest = new URL(safeNext(request.nextUrl.searchParams.get('next')), request.nextUrl.origin);
    return redirectKeepingCookies(dest, response);
  }

  return response;
}
