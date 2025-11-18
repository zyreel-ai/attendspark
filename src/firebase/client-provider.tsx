'use client';

import React, { createContext, useContext, ReactNode, useMemo } from 'react';
import { FirebaseApp, initializeApp, getApp, getApps } from 'firebase/app';
import { Firestore, getFirestore } from 'firebase/firestore';
import { Auth, getAuth } from 'firebase/auth';
import { firebaseConfig } from './config';

export interface FirebaseContextState {
  firebaseApp: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
}

export const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);


/**
 * FirebaseClientProvider initializes Firebase on the client and provides services.
 * This version is simplified and does not handle user authentication state.
 */
export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  const { firebaseApp, auth, firestore } = useMemo(() => {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    const auth = getAuth(app);
    const firestore = getFirestore(app);
    return { firebaseApp: app, auth, firestore };
  }, []);
  
  const contextValue: FirebaseContextState = useMemo(() => ({
      firebaseApp,
      firestore,
      auth,
  }), [firebaseApp, firestore, auth]);

  return (
    <FirebaseContext.Provider value={contextValue}>
      {children}
    </FirebaseContext.Provider>
  );
};

const useFirebaseContext = (): FirebaseContextState => {
    const context = useContext(FirebaseContext);
    if (context === undefined) {
        throw new Error('useFirebaseContext must be used within a FirebaseClientProvider.');
    }
    return context;
}

export const useAuth = (): Auth => useFirebaseContext().auth;
export const useFirestore = (): Firestore => useFirebaseContext().firestore;
export const useFirebaseApp = (): FirebaseApp => useFirebaseContext().firebaseApp;

// Dummy useUser hook since we removed auth.
export const useUser = () => ({
    user: null,
    isUserLoading: false,
    userError: null,
    refreshUser: async () => {}
});
