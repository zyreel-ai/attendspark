import type { Metadata } from 'next';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { GeofenceProvider } from '@/context/GeofenceContext';

export const metadata: Metadata = {
  title: 'AttendSpark',
  description: 'Effortless Attendance Tracking',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <FirebaseClientProvider>
          <GeofenceProvider>
            {children}
          </GeofenceProvider>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
