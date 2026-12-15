import type { Metadata } from 'next';
import { getEdition, progressTable } from '@/lib/edition';
import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { levelFor } from '@/lib/study/progress';
import { createClient } from '@/lib/supabase/server';
import AccountForm from './account-form';

export const metadata: Metadata = { title: 'Account' };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser();
  const { welcome } = await searchParams;
  const supabase = await createClient();

  const [profile, progress] = await Promise.all([
    supabase.from('profiles').select('display_name, created_at').eq('id', user.id).maybeSingle(),
    supabase.from(progressTable(await getEdition())).select('xp_total').eq('user_id', user.id).maybeSingle(),
  ]);
  if (profile.error) console.error('profile read failed:', profile.error.code, profile.error.message);

  const nickname = profile.data?.display_name ?? '';
  const firstTime = !profile.error && nickname === '';
  const xp: number = progress.data?.xp_total ?? 0;
  const lvl = levelFor(xp);

  return (
    <section className="card card-wide" aria-labelledby="account-title">
      <h1 id="account-title">Account</h1>
      <p className="lede">
        Signed in as <strong>{user.email}</strong>. Your email is never shown to other people.
      </p>

      {firstTime && (
        <p className="banner banner-warn" role="status">
          {welcome ? 'One last step: ' : ''}choose a nickname to start studying. Everyone is on the leaderboard under their
          nickname.
        </p>
      )}

      {profile.error && (
        <p className="banner banner-warn" role="status">
          Your profile could not be loaded. Did you run all the files in <code>supabase/migrations/</code> in your Supabase
          project?
        </p>
      )}

      <dl className="facts">
        <div>
          <dt>Level</dt>
          <dd>
            {lvl.level} · {lvl.title}
          </dd>
        </div>
        <div>
          <dt>Points</dt>
          <dd>{xp.toLocaleString('en-US')} XP</dd>
        </div>
        <div>
          <dt>Member since</dt>
          <dd>
            {profile.data?.created_at
              ? new Date(profile.data.created_at).toLocaleDateString('en-GB', { dateStyle: 'long' })
              : '—'}
          </dd>
        </div>
      </dl>

      <h2>Nickname</h2>
      <p className="lede">Everyone appears on the leaderboard. Others see only your nickname and your points.</p>
      <AccountForm nickname={nickname} firstTime={firstTime} />

      {!firstTime && (
        <p className="switch">
          <Link href="/study">Back to studying</Link> · <Link href="/leaderboard">See the leaderboard</Link>
        </p>
      )}
    </section>
  );
}
