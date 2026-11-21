export function supabaseEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // The new "publishable" key and the older "anon" key are both public keys and both work.
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      'Missing Supabase settings. Copy .env.example to .env.local and fill in ' +
        'NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, then restart the dev server.',
    );
  }
  return { url, key };
}

// Public address of the site, used for the link inside confirmation emails.
// The env var wins over request headers so a forged Host/Origin header cannot change it.
export function siteOrigin(fallback?: string | null): string {
  // SITE_URL (server-only) wins; NEXT_PUBLIC_SITE_URL is the older name and still works.
  const fromEnv = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL)?.replace(/\/+$/, '');
  return fromEnv || fallback || 'http://localhost:3000';
}
