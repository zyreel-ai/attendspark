'use client';

import { FirebaseClientProvider } from '@/firebase';
import { Toaster } from '@/components/ui/sonner';
import RecaptchaContainer from '@/components/RecaptchaContainer';

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseClientProvider>
      <RecaptchaContainer />
      {children}
      <Toaster />
    </FirebaseClientProvider>
  );
}
