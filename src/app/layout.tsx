import type { Metadata } from 'next';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Toaster } from '@/components/ui/toaster';

// Add this to your layout component
declare global {
  interface Window {
    recaptchaVerifier: any; // Or a more specific type if you have one
  }
}


export const metadata: Metadata = {
  title: 'NoteShare',
  description: 'A modern platform for sharing and discovering notes.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <FirebaseClientProvider>{children}</FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
