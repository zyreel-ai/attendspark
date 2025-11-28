
'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, Firestore } from 'firebase/firestore'

// Use a global variable to ensure emulators are connected only once.
// This is robust against HMR (Hot Module Replacement) in development.
declare global {
  var _emulatorsConnected: boolean | undefined;
}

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

if (process.env.NODE_ENV === 'development' && !globalThis._emulatorsConnected) {
    try {
        console.log("Connecting to Firebase emulators...");
        connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
        connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
        console.log("Successfully connected to Firebase emulators.");
        globalThis._emulatorsConnected = true;
    } catch (e: any) {
       // Check for specific emulator connection error codes to avoid logging on HMR.
       if (e.code !== 'functions/emulator-config-failed' && e.code !== 'auth/emulator-config-failed' && e.code !== 'firestore/emulator-config-failed' && !e.message.includes('already connected')) {
            console.error("Error connecting to Firebase emulators:", e);
       }
    }
}


// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase(): { firebaseApp: FirebaseApp, auth: Auth, firestore: Firestore } {
  return { firebaseApp: app, auth, firestore };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './errors';
export * from './error-emitter';

