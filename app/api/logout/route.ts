import { NextResponse, type NextRequest } from 'next/server';
import { endSession } from '@/lib/sign-out';
import { siteOrigin } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

// The "Log out" button inside the study page posts here (it is a plain HTML form).
export async function POST(request: NextRequest) {
  await endSession();
  return NextResponse.redirect(new URL('/login', siteOrigin(request.nextUrl.origin)), 303);
}
