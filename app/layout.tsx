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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Source+Sans+3:wght@400;600;700&display=swap"
        />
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
