'use client';

import { createContext } from 'react';
import { FirebaseApp } from 'firebase/app';
import { Firestore } from 'firebase/firestore';
import { Auth, RecaptchaVerifier } from 'firebase/auth';

// Define a user type that includes the custom 'role' field
export type AppUser = {
  uid: string;
  email: string | null;
  displayName: string;
  phoneNumber: string | null;
  photoURL: string | null;
  providerId: string;
  role?: 'student' | 'faculty' | 'admin';
  status?: 'complete' | 'incomplete';
  // This wraps the original Firebase user's method to ensure it's available.
  getIdToken: (forceRefresh?: boolean) => Promise<string>;
};

// Internal state for user authentication
interface UserAuthState {
  user: AppUser | null;
  isUserLoading: boolean;
  userError: Error | null;
}

interface RecaptchaState {
    verifier: RecaptchaVerifier | null;
    isRecaptchaLoading: boolean;
}

// Combined state for the Firebase context
export interface FirebaseContextState extends UserAuthState {
  areServicesAvailable: boolean; // True if core services (app, firestore, auth instance) are provided
  firebaseApp: FirebaseApp | null;
  firestore: Firestore | null;
  auth: Auth | null; // The Auth service instance
  recaptcha: RecaptchaState;
  refreshUser: () => Promise<void>; // Function to manually refresh user data
}

// Return type for useUser() - specific to user auth state
export interface UserHookResult extends UserAuthState {
  refreshUser: () => Promise<void>;
}

// React Context
export const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);
