import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Navbar from '@/components/navbar';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Locomotor Members', template: '%s · Locomotor Members' },
  description: 'Members-only study site for the Locomotor System course.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
