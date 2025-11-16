'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, RecaptchaVerifier } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

/**
 * A record containing the initialized Firebase services.
 * Now includes the RecaptchaVerifier.
 */
interface FirebaseServices {
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
  recaptchaVerifier: RecaptchaVerifier | null;
}

// A global variable to hold the singleton initialized services.
let firebaseServices: FirebaseServices | null = null;

/**
 * Initializes Firebase services if they haven't been already.
 * This function ensures that initialization happens only once (singleton pattern).
 * It also creates the RecaptchaVerifier instance once.
 * @returns An object containing the initialized Firebase app, auth, firestore, and verifier.
 */
export function initializeFirebase(): FirebaseServices {
  if (firebaseServices) {
    return firebaseServices;
  }

  const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  const auth = getAuth(app);
  const firestore = getFirestore(app);
  let recaptchaVerifier: RecaptchaVerifier | null = null;

  // IMPORTANT: This block only runs on the client-side, where the DOM is available.
  // It finds the persistent reCAPTCHA container and creates the verifier.
  if (typeof window !== 'undefined') {
    // We check for the container's existence before creating the verifier.
    if (document.getElementById('recaptcha-container')) {
        recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
            size: 'invisible',
        });
        // We render it immediately. Since the container is persistent, we don't
        // need to worry about it being removed from the DOM.
        recaptchaVerifier.render().catch(err => {
            console.error("reCAPTCHA render error:", err);
        });
    } else {
        console.error("Fatal: reCAPTCHA container not found in the DOM.");
    }
  }

  firebaseServices = {
    firebaseApp: app,
    auth: auth,
    firestore: firestore,
    recaptchaVerifier: recaptchaVerifier,
  };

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
