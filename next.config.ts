import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The private/ folder is read at run time by a few routes. Hosting platforms like Vercel only
  // upload files they can see being imported, so list the folder here to make sure it is shipped.
  // Keys are route globs, so the square brackets of the catch-all route have to be escaped
  // (the second key matches the same route with a wildcard, as a safety net).
  outputFileTracingIncludes: {
    '/study': ['./private/study.html', './private/rs/study.html'],
    '/study-files/\\[\\.\\.\\.path\\]': ['./private/data.json', './private/img/**/*', './private/rs/data.json', './private/rs/img/**/*'],
    '/study-files/*': ['./private/data.json', './private/img/**/*', './private/rs/data.json', './private/rs/img/**/*'],
    '/api/progress': ['./private/data.json', './private/rs/data.json'],
  },
  async headers() {
    return [
      {
        // Lets the browser keep a watched video for a day instead of asking for it again.
        source: '/videos/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
