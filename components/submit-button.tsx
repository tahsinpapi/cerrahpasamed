'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

// Disables itself while the form is being sent, so a double click cannot submit twice.
export default function SubmitButton({ children, pendingLabel }: { children: ReactNode; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary" disabled={pending} aria-disabled={pending}>
      {pending ? pendingLabel : children}
    </button>
  );
}
