import type { FieldErrors } from './validation';

// What a form action hands back to its form (shown as messages / kept as field values).
export type FormState = {
  error?: string;
  message?: string;
  fieldErrors?: FieldErrors;
  email?: string;
};
