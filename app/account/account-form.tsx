'use client';

import { useActionState } from 'react';
import { saveProfile, type ProfileState } from '@/app/actions/profile';
import SubmitButton from '@/components/submit-button';
import TextField from '@/components/text-field';

export default function AccountForm({ nickname, firstTime }: { nickname: string; firstTime: boolean }) {
  const [state, formAction] = useActionState<ProfileState, FormData>(saveProfile, {});

  // After a save, show what was saved; before that, what is stored.
  const shownNickname = state.nickname ?? nickname;

  return (
    <form action={formAction} noValidate>
      {state.error && (
        <p className="banner banner-error" role="alert">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="banner banner-ok" role="status">
          {state.message}
        </p>
      )}
      <input type="hidden" name="first" value={firstTime ? '1' : '0'} />
      <TextField label="Nickname" name="nickname" autoComplete="nickname" defaultValue={shownNickname} />
      <p className="hint" style={{ marginTop: '-0.5rem', marginBottom: '1rem' }}>
        3 to 24 characters. Everyone sees it on the leaderboard, so do not use your email or your full name.
      </p>
      <SubmitButton pendingLabel="Saving…">{firstTime ? 'Save and start studying' : 'Save'}</SubmitButton>
    </form>
  );
}
