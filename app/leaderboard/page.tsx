import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { levelFor } from '@/lib/study/progress';
import { createClient } from '@/lib/supabase/server';
import { getEdition } from '@/lib/edition';

export const metadata: Metadata = { title: 'Leaderboard' };

type Row = { place: number; nickname: string; xp: number; is_me: boolean };

const TOP = 5;

export default async function LeaderboardPage() {
  const user = await requireUser();
  const supabase = await createClient();
  // Each edition has its own board: the Respiratory one counts only its own points and members.
  const board = (await getEdition()) === 'rs' ? 'leaderboard_top_rs' : 'leaderboard_top';
  const [{ data, error }, { data: profile }] = await Promise.all([
    supabase.rpc(board, { max_rows: TOP }),
    supabase.from('profiles').select('display_name').eq('id', user.id).maybeSingle(),
  ]);
  if (error) console.error('leaderboard failed:', error.code, error.message);

  const rows: Row[] = Array.isArray(data) ? (data as Row[]).slice(0, TOP) : [];
  const hasNickname = !!profile?.display_name;
  const meOnBoard = rows.some((r) => r.is_me);

  return (
    <section className="card card-wide" aria-labelledby="lb-title">
      <h1 id="lb-title">Leaderboard</h1>
      <p className="lede">The top 5 by points. Everyone appears under their nickname; nobody&apos;s email is shown.</p>

      {error ? (
        <p className="banner banner-warn" role="status">
          The leaderboard could not be loaded. Did you run all the files in <code>supabase/migrations/</code> in your Supabase project?
        </p>
      ) : rows.length === 0 ? (
        <p className="banner banner-warn" role="status">
          Nobody has a nickname yet. Be the first: <Link href="/account">pick a nickname</Link>.
        </p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="sr-only">Top players by points</caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Nickname</th>
                <th scope="col">Level</th>
                <th scope="col" className="num">
                  Points
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.place} className={r.is_me ? 'me' : undefined}>
                  <td>{r.place}</td>
                  <td>
                    {r.nickname}
                    {r.is_me && <span className="you"> (you)</span>}
                  </td>
                  <td>{levelFor(r.xp).title}</td>
                  <td className="num">{r.xp.toLocaleString('en-US')} XP</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!error && !meOnBoard && !hasNickname && (
        <p className="hint">
          You are not on the board yet. <Link href="/account">Choose a nickname</Link> to join in.
        </p>
      )}
      {!error && !meOnBoard && hasNickname && rows.length > 0 && (
        <p className="hint">You are not in the top 5 yet. Keep answering questions to climb the board.</p>
      )}
      <p className="hint">Points are reported by each player&apos;s browser, so treat the board as friendly competition.</p>
      <p className="switch">
        <Link href="/study">Back to studying</Link>
      </p>
    </section>
  );
}
