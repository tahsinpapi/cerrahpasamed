// The "?next=" value comes from the URL, so it is attacker-controlled.
// Only same-site paths are allowed; anything else falls back to a safe default.

const BASE = 'http://safe-redirect.invalid';

export function safeNext(value: unknown, fallback = '/study'): string {
  if (typeof value !== 'string') return fallback;
  const v = value.trim();
  if (!v || v.length > 2048) return fallback;
  // Must be a path ("/x"), not "//host", "/\host" or a full URL.
  if (v[0] !== '/' || v[1] === '/' || v[1] === '\\') return fallback;
  if (/[\\\u0000-\u001f\u007f]/.test(v)) return fallback;

  let url: URL;
  try {
    url = new URL(v, BASE);
  } catch {
    return fallback;
  }
  if (url.origin !== BASE) return fallback;
  // Never send someone back to the sign-in pages (redirect loops).
  if (/^\/(login|signup)(\/|$)/.test(url.pathname)) return fallback;
  return url.pathname + url.search + url.hash;
}
