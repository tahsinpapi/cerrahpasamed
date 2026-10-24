// Shared by the browser (instant feedback) and the server actions (the real check).
// Never trust the browser copy: the server always validates again.

export const EMAIL_MAX = 254;
export const PASSWORD_MIN = 8;
// Supabase Auth hashes passwords with bcrypt, which only uses the first 72 bytes.
export const PASSWORD_MAX_BYTES = 72;

export type FieldName = 'email' | 'password' | 'confirm';
export type FieldErrors = Partial<Record<FieldName, string>>;
export type ValidationResult = { ok: boolean; errors: FieldErrors };

// HTML-spec style address check, with a required dot in the domain.
const EMAIL_RE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function normalizeEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function validateEmail(raw: unknown): string | null {
  const email = normalizeEmail(raw);
  if (!email) return 'Enter your email address.';
  const at = email.indexOf('@');
  if (
    email.length > EMAIL_MAX ||
    at < 1 ||
    at > 64 ||
    email.includes('..') ||
    !EMAIL_RE.test(email)
  ) {
    return 'Enter a valid email address, like name@example.com.';
  }
  return null;
}

export type PasswordRule = { id: string; label: string; test: (password: string) => boolean };

export const passwordRules: PasswordRule[] = [
  { id: 'length', label: `At least ${PASSWORD_MIN} characters`, test: (p) => p.length >= PASSWORD_MIN },
  { id: 'letter', label: 'At least one letter', test: (p) => /\p{L}/u.test(p) },
  { id: 'number', label: 'At least one number', test: (p) => /\p{Nd}/u.test(p) },
];

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function validatePassword(raw: unknown): string | null {
  const password = typeof raw === 'string' ? raw : '';
  if (!password) return 'Enter a password.';
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (!/\p{L}/u.test(password)) return 'Include at least one letter.';
  if (!/\p{Nd}/u.test(password)) return 'Include at least one number.';
  if (byteLength(password) > PASSWORD_MAX_BYTES) return 'Password is too long (72 characters at most).';
  return null;
}

export function validateConfirm(password: unknown, confirm: unknown): string | null {
  if (typeof confirm !== 'string' || !confirm) return 'Re-enter your password.';
  if (confirm !== password) return 'Passwords do not match.';
  return null;
}

function collect(entries: [FieldName, string | null][]): ValidationResult {
  const errors: FieldErrors = {};
  for (const [name, message] of entries) if (message) errors[name] = message;
  return { ok: Object.keys(errors).length === 0, errors };
}

export function validateSignup(input: { email: unknown; password: unknown; confirm: unknown }): ValidationResult {
  return collect([
    ['email', validateEmail(input.email)],
    ['password', validatePassword(input.password)],
    ['confirm', validateConfirm(input.password, input.confirm)],
  ]);
}

// At login we do NOT apply the password rules: an older account may predate them.
export function validateLogin(input: { email: unknown; password: unknown }): ValidationResult {
  const password = typeof input.password === 'string' ? input.password : '';
  return collect([
    ['email', validateEmail(input.email)],
    ['password', password ? null : 'Enter your password.'],
  ]);
}
