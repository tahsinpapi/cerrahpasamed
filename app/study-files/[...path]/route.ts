import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { readPrivate } from '@/lib/study/files';
import { getEdition, privatePrefix } from '@/lib/edition';

export const dynamic = 'force-dynamic';

// Serves the study data and the question pictures, to signed-in users only.
// Only two things can be requested: data.json and img/<file>.
export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse('Please log in.', { status: 401, headers: { 'cache-control': 'private, no-store' } });

  const { path: parts } = await params;
  const allowed = (parts.length === 1 && parts[0] === 'data.json') || (parts.length === 2 && parts[0] === 'img');
  const file = allowed ? await readPrivate([...privatePrefix(await getEdition()), ...parts]) : null;
  if (!file) return new NextResponse('Not found', { status: 404 });

  const isImage = parts[0] === 'img';
  // private = browsers may keep it, shared caches (CDNs) must not.
  const cacheControl = isImage ? 'private, max-age=86400' : 'private, max-age=300';
  // A fingerprint of the file: when the browser already has this exact version it gets
  // "304 Not Modified" and does not download the (several MB) question file again.
  const etag = '"' + createHash('sha1').update(file.body).digest('base64url') + '"';
  if (request.headers.get('if-none-match') === etag) {
    return new NextResponse(null, { status: 304, headers: { etag, 'cache-control': cacheControl } });
  }
  return new NextResponse(file.body as BodyInit, {
    headers: { 'content-type': file.type, 'cache-control': cacheControl, etag },
  });
}
