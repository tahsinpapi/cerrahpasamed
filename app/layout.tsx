import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import Navbar from '@/components/navbar';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Cardiovascular 2002 Members', template: '%s · Cardiovascular 2002 Members' },
  description: 'Members-only study site for the Cardiovascular System 2002 course.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main className="container">{children}</main>
        <Analytics />
      </body>
    </html>
  );
}
