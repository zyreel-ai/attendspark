
'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, Firestore } from 'firebase/firestore'

function getSdks(app: FirebaseApp) {
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  if (process.env.NODE_ENV === 'development') {
    // This is the only place emulators should be connected.
    // The logic to check if they are already connected is removed for simplicity
    // as initializeFirebase() is structured to only run this once.
    try {
        connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
        connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
    } catch (e) {
        console.error("Error connecting to Firebase emulators. This is expected if the emulators are already running and connected. Error:", e);
    }
  }

  return { auth, firestore };
}


// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase(): { firebaseApp: FirebaseApp, auth: Auth, firestore: Firestore } {
  const isConfigAvailable = firebaseConfig && Object.keys(firebaseConfig).length > 0;

  if (!isConfigAvailable) {
      throw new Error("Firebase config is missing. App cannot run without Firebase services.");
  }
  
  if (getApps().length > 0) {
    const app = getApp();
    const auth = getAuth(app);
    const firestore = getFirestore(app);
    return { firebaseApp: app, auth, firestore };
  }

  const firebaseApp = initializeApp(firebaseConfig);
  const { auth, firestore } = getSdks(firebaseApp);
  
  return { firebaseApp, auth, firestore };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './errors';
export * from './error-emitter';
