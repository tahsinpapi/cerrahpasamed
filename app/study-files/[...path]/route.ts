import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { readPrivate } from '@/lib/study/files';
import { getEdition, privatePrefix } from '@/lib/edition';

export const dynamic = 'force-dynamic';

// Serves the study data and the question pictures, to signed-in users only.
// Only two things can be requested: data.json and img/<file>.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse('Please log in.', { status: 401, headers: { 'cache-control': 'private, no-store' } });

  const { path: parts } = await params;
  const allowed = (parts.length === 1 && parts[0] === 'data.json') || (parts.length === 2 && parts[0] === 'img');
  const file = allowed ? await readPrivate([...privatePrefix(await getEdition()), ...parts]) : null;
  if (!file) return new NextResponse('Not found', { status: 404 });

  const isImage = parts[0] === 'img';
  return new NextResponse(file.body as BodyInit, {
    headers: {
      'content-type': file.type,
      // private = browsers may keep it, shared caches (CDNs) must not.
      'cache-control': isImage ? 'private, max-age=86400' : 'private, max-age=300',
    },
  });
}
