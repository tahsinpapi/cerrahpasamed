'use client';

import { useId } from 'react';

type Props = {
  label: string;
  name: string;
  type?: 'text' | 'email';
  autoComplete?: string;
  defaultValue?: string;
  error?: string;
  required?: boolean;
};

export default function TextField({ label, name, type = 'text', autoComplete, defaultValue, error, required = true }: Props) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        inputMode={type === 'email' ? 'email' : undefined}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={defaultValue}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && (
        <p id={errorId} className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
