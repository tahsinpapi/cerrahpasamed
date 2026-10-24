import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { levelFor } from '@/lib/study/progress';
import { createClient } from '@/lib/supabase/server';
import AccountForm from './account-form';

export const metadata: Metadata = { title: 'Account' };

export default async function AccountPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const [profile, progress] = await Promise.all([
    supabase.from('profiles').select('display_name, leaderboard_opt_in, created_at').eq('id', user.id).maybeSingle(),
    supabase.from('study_progress').select('xp_total').eq('user_id', user.id).maybeSingle(),
  ]);
  if (profile.error) console.error('profile read failed:', profile.error.code, profile.error.message);

  const xp: number = progress.data?.xp_total ?? 0;
  const lvl = levelFor(xp);

  return (
    <section className="card card-wide" aria-labelledby="account-title">
      <h1 id="account-title">Account</h1>
      <p className="lede">
        Signed in as <strong>{user.email}</strong>. Your email is never shown to other people.
      </p>

      {profile.error && (
        <p className="banner banner-warn" role="status">
          Your profile could not be loaded. Did you run both files in <code>supabase/migrations/</code> in your Supabase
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

      <h2>Leaderboard</h2>
      <p className="lede">
        Pick a nickname and switch the leaderboard on to compete with your classmates. Others see only your nickname and
        points.
      </p>
      <AccountForm nickname={profile.data?.display_name ?? ''} optIn={Boolean(profile.data?.leaderboard_opt_in)} />

      <p className="switch">
        <Link href="/study">Back to studying</Link> · <Link href="/leaderboard">See the leaderboard</Link>
      </p>
    </section>
  );
}
