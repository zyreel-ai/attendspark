
'use client';

import { Toaster } from '@/components/ui/sonner';

// This component is now simplified to only include client-side providers
// that need to be wrapped within the main FirebaseProvider.
export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster />
    </>
  );
}
