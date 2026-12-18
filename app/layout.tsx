import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import Navbar from '@/components/navbar';
import SiteFooter from '@/components/site-footer';
import { SITE_NAME } from '@/lib/site';
import './globals.css';

const SHORT = SITE_NAME.replace(' System', '');
export const metadata: Metadata = {
  title: { default: `${SHORT} Members`, template: `%s · ${SHORT} Members` },
  description: `Members-only study site for the ${SITE_NAME} course.`,
};

// Runs before the page paints, so a saved night-mode choice never flashes the light theme first.
const THEME_SCRIPT = `try{var t=localStorage.getItem('cv-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-edition="rs" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Navbar />
        <main className="container">{children}</main>
        <SiteFooter />
        <Analytics />
      </body>
    </html>
  );
}
