
'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, Firestore } from 'firebase/firestore'

// A global flag to ensure emulators are connected only once.
let emulatorsConnected = false;

function getSdks(app: FirebaseApp) {
  const auth = getAuth(app);
  const firestore = getFirestore(app);

  if (process.env.NODE_ENV === 'development' && !emulatorsConnected) {
    try {
        // This is the only place emulators should be connected.
        connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
        connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
        emulatorsConnected = true; // Set the flag to prevent re-connection
        console.log("Successfully connected to Firebase emulators.");
    } catch (e) {
        console.error("Error connecting to Firebase emulators:", e);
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
  
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  const { auth, firestore } = getSdks(app);
  
  return { firebaseApp: app, auth, firestore };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './errors';
export * from './error-emitter';
