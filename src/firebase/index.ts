'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

/**
 * A record containing the initialized Firebase services.
 */
interface FirebaseServices {
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

// A global variable to hold the initialized services.
let firebaseServices: FirebaseServices | null = null;

/**
 * Initializes Firebase services if they haven't been already.
 * This function ensures that initialization happens only once.
 * @returns An object containing the initialized Firebase app, auth, and firestore instances.
 */
export function initializeFirebase(): FirebaseServices {
  if (!firebaseServices) {
    const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    firebaseServices = {
      firebaseApp: app,
      auth: getAuth(app),
      firestore: getFirestore(app),
    };
  }
  return firebaseServices;
}


export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
