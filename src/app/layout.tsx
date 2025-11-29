import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from './providers';
import AuthGuard from '@/components/auth/AuthGuard';

export const metadata: Metadata = {
  title: 'AttendSpark',
  description: 'Effortless Attendance Tracking',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full">
        <Providers>
          <AuthGuard>
            {children}
          </AuthGuard>
        </Providers>
      </body>
    </html>
  );
}
