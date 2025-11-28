
'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase() {
  const isConfigAvailable = firebaseConfig && Object.keys(firebaseConfig).length > 0;

  if (getApps().length === 0) {
    if (!isConfigAvailable) {
      // In a production environment, you might want to handle this differently,
      // e.g., by throwing an error or using a mock implementation.
      console.warn("Firebase config is missing. App will run without Firebase services.");
      // Return a mock/empty object if no config is available.
      return { firebaseApp: null, auth: null, firestore: null };
    }
    
    const app = initializeApp(firebaseConfig);
    
    // In a development environment, connect to the emulators.
    if (process.env.NODE_ENV === 'development') {
      const auth = getAuth(app);
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      const firestore = getFirestore(app);
      connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
    }

    return getSdks(app);
  }

  // If already initialized, return the SDKs with the already initialized App
  return getSdks(getApp());
}


export function getSdks(firebaseApp: FirebaseApp) {
  const auth = getAuth(firebaseApp);
  const firestore = getFirestore(firebaseApp);

  if (process.env.NODE_ENV === 'development') {
    // Check if emulators are already connected to avoid re-connecting on HMR
    if (!(auth as any)._isEmulator) {
       connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    }
     if (!(firestore as any)._isEmulator) {
      connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
    }
  }

  return {
    firebaseApp,
    auth,
    firestore
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './errors';
export * from './error-emitter';
