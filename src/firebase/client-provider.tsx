'use client';

import React, { createContext, useContext, ReactNode, useMemo, useState, useEffect, useCallback } from 'react';
import { FirebaseApp, initializeApp, getApp, getApps } from 'firebase/app';
import { Firestore, getFirestore, doc, getDoc } from 'firebase/firestore';
import { Auth, User, onAuthStateChanged, RecaptchaVerifier, getAuth } from 'firebase/auth';
import { firebaseConfig } from './config';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';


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
  areServicesAvailable: boolean;
  firebaseApp: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
  recaptcha: RecaptchaState;
  refreshUser: () => Promise<void>;
}

// Return type for useUser() - specific to user auth state
export interface UserHookResult extends UserAuthState {
  refreshUser: () => Promise<void>;
}

// React Context
export const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);


/**
 * FirebaseClientProvider initializes Firebase on the client, manages and provides 
 * Firebase services and user authentication state.
 */
export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  const { firebaseApp, auth, firestore } = useMemo(() => {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    const auth = getAuth(app);
    const firestore = getFirestore(app);
    return { firebaseApp: app, auth, firestore };
  }, []);

  const [userAuthState, setUserAuthState] = useState<UserAuthState>({
    user: null,
    isUserLoading: true,
    userError: null,
  });

  const [recaptcha, setRecaptcha] = useState<RecaptchaState>({
      verifier: null,
      isRecaptchaLoading: true,
  });
  
  // Effect to manage the recaptcha verifier state
  useEffect(() => {
    // This block only runs on the client-side, where the DOM is available.
    if (typeof window !== 'undefined') {
        const recaptchaContainer = document.getElementById('recaptcha-container');
        if (recaptchaContainer) {
            const verifier = new RecaptchaVerifier(auth, recaptchaContainer, {
                size: 'invisible',
            });

            verifier.render().then(() => {
                setRecaptcha({ verifier: verifier, isRecaptchaLoading: false });
            }).catch(err => {
                console.error("reCAPTCHA render error:", err);
                setRecaptcha({ verifier: null, isRecaptchaLoading: false });
            });
        } else {
            console.error("Fatal: reCAPTCHA container not found in the DOM.");
            setRecaptcha({ verifier: null, isRecaptchaLoading: false });
        }
    }
  }, [auth]);


  const fetchAndSetUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUserAuthState({ user: null, isUserLoading: false, userError: null });
      return;
    }
    
    const createSafeUser = (role?: AppUser['role'], status?: AppUser['status'], firestoreData: any = {}): AppUser => ({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firestoreData.name || firebaseUser.displayName || 'User',
        phoneNumber: firebaseUser.phoneNumber,
        photoURL: firebaseUser.photoURL,
        providerId: firebaseUser.providerId,
        role: role,
        status: status,
        getIdToken: (forceRefresh?: boolean) => firebaseUser.getIdToken(forceRefresh),
    });

    try {
      const userDocRef = doc(firestore, "users", firebaseUser.uid);
      const docSnap = await getDoc(userDocRef);
      
      if (docSnap.exists()) {
        const userData = docSnap.data();
        const updatedUser = createSafeUser(userData.role, 'complete', userData);
        setUserAuthState({ user: updatedUser, isUserLoading: false, userError: null });
      } else {
        const incompleteUser = createSafeUser(undefined, 'incomplete');
        setUserAuthState({ user: incompleteUser, isUserLoading: false, userError: null });
      }
    } catch (error: any) {
        console.error("FirebaseProvider: User document fetch error:", error);
        const fallbackUser = createSafeUser(undefined, 'incomplete');
        setUserAuthState({ user: fallbackUser, isUserLoading: false, userError: error });
    }
  }, [firestore]);


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        fetchAndSetUser(firebaseUser);
      },
      (error) => {
        console.error("FirebaseProvider: onAuthStateChanged error:", error);
        setUserAuthState({ user: null, isUserLoading: false, userError: error });
      }
    );
    return () => unsubscribe();
  }, [auth, fetchAndSetUser]);

  const refreshUser = useCallback(async () => {
    if (auth.currentUser) {
        await auth.currentUser.reload();
        await fetchAndSetUser(auth.currentUser);
    }
  }, [auth, fetchAndSetUser]);

  const contextValue: FirebaseContextState = useMemo(() => ({
      areServicesAvailable: true,
      firebaseApp,
      firestore,
      auth,
      recaptcha,
      user: userAuthState.user,
      isUserLoading: userAuthState.isUserLoading,
      userError: userAuthState.userError,
      refreshUser,
  }), [firebaseApp, firestore, auth, userAuthState, recaptcha, refreshUser]);

  return (
    <FirebaseContext.Provider value={contextValue}>
      <FirebaseErrorListener />
      {children}
    </FirebaseContext.Provider>
  );
};

// Internal hook to access the full context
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
export const useRecaptchaVerifier = (): RecaptchaState => useFirebaseContext().recaptcha;
export const useUser = (): UserHookResult => {
  const { user, isUserLoading, userError, refreshUser } = useFirebaseContext();
  return { user, isUserLoading, userError, refreshUser };
};
