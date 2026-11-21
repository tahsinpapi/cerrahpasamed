'use client';

import Link from 'next/link';
import { useActionState, useState, type FormEvent } from 'react';
import { signup } from '@/app/actions/auth';
import PasswordInput from '@/components/password-input';
import SubmitButton from '@/components/submit-button';
import TextField from '@/components/text-field';
import type { FormState } from '@/lib/types';
import { passwordRules, validateSignup, type FieldErrors } from '@/lib/validation';

export default function SignupForm() {
  const [state, formAction] = useActionState<FormState, FormData>(signup, {});
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [password, setPassword] = useState('');

  const errors: FieldErrors = Object.keys(clientErrors).length > 0 ? clientErrors : (state.fieldErrors ?? {});

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const result = validateSignup({
      email: data.get('email'),
      password: data.get('password'),
      confirm: data.get('confirm'),
    });
    if (!result.ok) {
      event.preventDefault();
      setClientErrors(result.errors);
    } else {
      setClientErrors({});
    }
  }

  if (state.message) {
    return (
      <section className="card" aria-labelledby="signup-done-title">
        <h1 id="signup-done-title">Check your email</h1>
        <p className="banner banner-ok" role="status">
          {state.message}
        </p>
        <p className="switch">
          Already confirmed? <Link href="/login">Log in</Link>
        </p>
      </section>
    );
  }

  return (
    <section className="card" aria-labelledby="signup-title">
      <p className="eyebrow">Cardiovascular System 2002 · Members</p>
      <h1 id="signup-title">Create your account</h1>
      <p className="lede">Use your email and choose a password.</p>

      {state.error && (
        <p className="banner banner-error" role="alert">
          {state.error}
        </p>
      )}

      <form action={formAction} onSubmit={onSubmit} onReset={() => setPassword('')} noValidate>
        <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={state.email} error={errors.email} />
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="new-password"
          error={errors.password}
          onValueChange={setPassword}
        />
        <ul className="rules" aria-label="Password requirements">
          {passwordRules.map((rule) => {
            const met = rule.test(password);
            return (
              <li key={rule.id} className={met ? 'met' : undefined}>
                <span aria-hidden="true">{met ? '✓' : '○'}</span> {rule.label}
                <span className="sr-only">{met ? ' (done)' : ' (not yet)'}</span>
              </li>
            );
          })}
        </ul>
        <PasswordInput label="Confirm password" name="confirm" autoComplete="new-password" error={errors.confirm} />
        <SubmitButton pendingLabel="Creating account…">Sign up</SubmitButton>
      </form>

      <p className="switch">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </section>
  );
}
