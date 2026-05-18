import type { Metadata } from 'next';
import Providers from '@/components/Providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'UpSource — Candidate Vault',
  description: 'Internal candidate database for recruitment teams',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface-50 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
