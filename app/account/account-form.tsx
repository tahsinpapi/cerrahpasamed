'use client';

import { useActionState, useId } from 'react';
import { saveProfile, type ProfileState } from '@/app/actions/profile';
import SubmitButton from '@/components/submit-button';
import TextField from '@/components/text-field';

export default function AccountForm({ nickname, optIn }: { nickname: string; optIn: boolean }) {
  const [state, formAction] = useActionState<ProfileState, FormData>(saveProfile, {});
  const checkId = useId();

  // After a save, show what was saved; before that, what is stored.
  const shownNickname = state.nickname ?? nickname;
  const shownOptIn = state.optIn ?? optIn;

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
      <TextField label="Nickname" name="nickname" autoComplete="nickname" defaultValue={shownNickname} required={false} />
      <p className="hint" style={{ marginTop: '-0.5rem', marginBottom: '1rem' }}>
        3 to 24 characters. Do not use your real full name or your email.
      </p>
      <div className="check">
        <input id={checkId} type="checkbox" name="optin" defaultChecked={shownOptIn} />
        <label htmlFor={checkId}>Show me on the leaderboard</label>
      </div>
      <SubmitButton pendingLabel="Saving…">Save</SubmitButton>
    </form>
  );
}
