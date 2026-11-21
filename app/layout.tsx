import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import Navbar from '@/components/navbar';
import SiteFooter from '@/components/site-footer';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Cardiovascular 2002 Members', template: '%s · Cardiovascular 2002 Members' },
  description: 'Members-only study site for the Cardiovascular System 2002 course.',
};

// Runs before the page paints, so a saved night-mode choice never flashes the light theme first.
const THEME_SCRIPT = `try{var t=localStorage.getItem('cv-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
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
