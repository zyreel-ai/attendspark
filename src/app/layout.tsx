import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ClientProviders } from './client-providers';
import RecaptchaContainer from '@/components/RecaptchaContainer';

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
        <RecaptchaContainer />
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
