import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { parseSaveRequest, sanitizeProgress } from '@/lib/study/progress';
import { getReference } from '@/lib/study/reference';
import { getEdition, progressTable } from '@/lib/edition';

export const dynamic = 'force-dynamic';

const HEADERS = { 'cache-control': 'private, no-store' };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: HEADERS });
}

// GET: the signed-in user's saved progress (and the name to show in the study page's top bar).
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const edition = await getEdition();
  const supabase = await createClient();
  const [progress, profile] = await Promise.all([
    supabase.from(progressTable(edition)).select('rev, sb, xp').eq('user_id', user.id).maybeSingle(),
    supabase.from('profiles').select('display_name').eq('id', user.id).maybeSingle(),
  ]);
  if (progress.error) {
    console.error('progress read failed:', progress.error.code, progress.error.message);
    return json({ error: 'failed' }, 500);
  }

  const row = progress.data;
  const ref = await getReference(edition);
  return json({
    uid: user.id,
    email: user.email,
    nickname: profile.data?.display_name ?? null,
    rev: row?.rev ?? 0,
    // Checked again on the way out, so a hand-edited row can never confuse the study page.
    progress: row ? sanitizeProgress({ sb: row.sb, xp: row.xp }, ref) : null,
  });
}

// PUT: save progress. "base" is the revision the browser started from. If the server already
// has a newer one (another device saved first) the answer is 409 and nothing is overwritten.
export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const edition = await getEdition();
  const ref = await getReference(edition);
  const parsed = parseSaveRequest(await request.text(), ref);
  if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
  const { base, progress } = parsed;
  const values = {
    sb: progress.sb,
    xp: progress.xp,
    xp_total: parsed.xpTotal,
    updated_at: new Date().toISOString(),
  };

  const supabase = await createClient();
  let rev = base + 1;
  if (base === 0) {
    // First save for this account. If a row already exists, someone saved first.
    const { error } = await supabase.from(progressTable(edition)).insert({ user_id: user.id, rev: 1, ...values });
    if (error) {
      if (error.code === '23505') return json({ ok: false, conflict: true }, 409);
      console.error('progress insert failed:', error.code, error.message);
      return json({ error: error.code === '23514' ? 'too large' : 'failed' }, error.code === '23514' ? 413 : 500);
    }
    rev = 1;
  } else {
    // Compare-and-swap: only succeeds if the stored revision still equals "base".
    const { data, error } = await supabase
      .from(progressTable(edition))
      .update({ rev: base + 1, ...values })
      .eq('user_id', user.id)
      .eq('rev', base)
      .select('rev');
    if (error) {
      console.error('progress update failed:', error.code, error.message);
      return json({ error: error.code === '23514' ? 'too large' : 'failed' }, error.code === '23514' ? 413 : 500);
    }
    if (!data || data.length === 0) return json({ ok: false, conflict: true }, 409);
  }
  return json({ ok: true, rev, xp: values.xp_total });
}
