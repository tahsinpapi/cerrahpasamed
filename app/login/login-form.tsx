'use client';

import Link from 'next/link';
import { useActionState, useState, type FormEvent } from 'react';
import { login } from '@/app/actions/auth';
import PasswordInput from '@/components/password-input';
import SubmitButton from '@/components/submit-button';
import TextField from '@/components/text-field';
import type { FormState } from '@/lib/types';
import { validateLogin, type FieldErrors } from '@/lib/validation';

export default function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, formAction] = useActionState<FormState, FormData>(login, {});
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});

  // Browser-side check for instant feedback. The server action checks everything again.
  const errors: FieldErrors = Object.keys(clientErrors).length > 0 ? clientErrors : (state.fieldErrors ?? {});

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const result = validateLogin({ email: data.get('email'), password: data.get('password') });
    if (!result.ok) {
      event.preventDefault();
      setClientErrors(result.errors);
    } else {
      setClientErrors({});
    }
  }

  return (
    <section className="card" aria-labelledby="login-title">
      <p className="eyebrow">Cardiovascular System 2002 · Members</p>
      <h1 id="login-title">Log in</h1>
      <p className="lede">Welcome back. Enter your email and password.</p>

      {notice && !state.error && (
        <p className="banner banner-warn" role="status">
          {notice}
        </p>
      )}
      {state.error && (
        <p className="banner banner-error" role="alert">
          {state.error}
        </p>
      )}

      <form action={formAction} onSubmit={onSubmit} noValidate>
        <input type="hidden" name="next" value={next} />
        <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={state.email} error={errors.email} />
        <PasswordInput label="Password" name="password" autoComplete="current-password" error={errors.password} />
        <SubmitButton pendingLabel="Logging in…">Log in</SubmitButton>
      </form>

      <p className="switch">
        New here? <Link href="/signup">Create an account</Link>
      </p>
    </section>
  );
}
