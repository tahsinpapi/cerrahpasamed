// Runs before every page request. Next.js 16 calls this file "proxy".
// On Next.js 15 or older: rename this file to middleware.ts and the function to "middleware".
import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Everything except static files and images.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|ttf|woff|woff2)$).*)'],
};
