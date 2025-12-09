'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

// This function is now the single source of truth for initializing Firebase.
// It is called once in the root layout.
export function initializeFirebase(): { firebaseApp: FirebaseApp, auth: Auth, firestore: Firestore } {
  let app: FirebaseApp;
  if (getApps().length === 0) {
    if (!firebaseConfig.projectId) {
      throw new Error("Firebase config is missing. App cannot run without Firebase services.");
    }
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }

  const auth = getAuth(app);
  const firestore = getFirestore(app);

  // NOTE: Emulator connection logic has been removed to connect to production services.
  // In a local development environment, you might use the following:
  // if (process.env.NODE_ENV === 'development') {
  //   try {
  //     connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  //     connectFirestoreEmulator(firestore, 'localhost', 8080);
  //   } catch (e) {
  //     console.warn("Firebase Emulators not running or accessible.", e);
  //   }
  // }

  return { firebaseApp: app, auth, firestore };
}

export * from './provider';
export * from './auth/use-user';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './errors';
export * from './error-emitter';
