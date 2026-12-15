import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import Navbar from '@/components/navbar';
import SiteFooter from '@/components/site-footer';
import { EDITION_NAME, getEdition } from '@/lib/edition';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const name = EDITION_NAME[await getEdition()];
  const short = name.replace(' System', '');
  return {
    title: { default: `${short} Members`, template: `%s · ${short} Members` },
    description: `Members-only study site for the ${name} course.`,
  };
}

// Runs before the page paints, so a saved night-mode choice never flashes the light theme first.
const THEME_SCRIPT = `try{var t=localStorage.getItem('cv-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;}catch(e){}`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const edition = await getEdition();
  return (
    <html lang="en" data-edition={edition} suppressHydrationWarning>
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
