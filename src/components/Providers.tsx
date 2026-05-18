'use client';

import { SessionProvider } from 'next-auth/react';
import { Toaster } from 'react-hot-toast';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#2d2a26',
            borderRadius: '14px',
            boxShadow: '0 10px 25px rgba(26,23,20,0.1)',
            border: '1px solid #ebe8e3',
            fontFamily: 'var(--font-body)',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#2d9d6f', secondary: '#fff' } },
          error: { iconTheme: { primary: '#d94545', secondary: '#fff' } },
        }}
      />
    </SessionProvider>
  );
}
