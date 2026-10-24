'use client';

import { useId, useState, type ChangeEvent } from 'react';

type Props = {
  label: string;
  name: string;
  autoComplete: 'current-password' | 'new-password';
  error?: string;
  hint?: string;
  onValueChange?: (value: string) => void;
};

// Password field with a show/hide toggle. The toggle is a real button, so it works
// with keyboard and screen readers (aria-pressed says whether the password is visible).
export default function PasswordInput({ label, name, autoComplete, error, hint, onValueChange }: Props) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="pw">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={onValueChange ? (e: ChangeEvent<HTMLInputElement>) => onValueChange(e.target.value) : undefined}
        />
        <button
          type="button"
          className="pw-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && !error && (
        <p id={hintId} className="hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
