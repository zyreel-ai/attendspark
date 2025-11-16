'use client';

import React, { type ReactNode } from 'react';
import { FirebaseProvider } from '@/firebase/provider';
import { initializeFirebase } from '@/firebase';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

// This component now simply gets the singleton instance of firebase services
// and passes it to the provider. The useMemo hook is no longer needed as
// initializeFirebase now guarantees it only runs once.
export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const firebaseServices = initializeFirebase();

  return (
    <FirebaseProvider
      firebaseApp={firebaseServices.firebaseApp}
      auth={firebaseServices.auth}
      firestore={firebaseServices.firestore}
      recaptchaVerifier={firebaseServices.recaptchaVerifier}
    >
      {children}
    </FirebaseProvider>
  );
}
