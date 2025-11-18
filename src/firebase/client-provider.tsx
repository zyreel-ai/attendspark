
'use client';

import React, { createContext, useContext, ReactNode, useMemo, useState, useEffect, useCallback } from 'react';
import { FirebaseApp, initializeApp, getApp, getApps } from 'firebase/app';
import { Firestore, getFirestore } from 'firebase/firestore';
import { Auth, User, onAuthStateChanged, RecaptchaVerifier, getAuth, IdTokenResult } from 'firebase/auth';
import { firebaseConfig } from './config';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';

// Define a user type that includes the custom 'role' field from the auth token
export type AppUser = {
  uid: string;
  email: string | null;
  displayName: string;
  phoneNumber: string | null;
  photoURL: string | null;
  providerId: string;
  isAnonymous: boolean;
  role?: 'student' | 'faculty' | 'admin' | 'guest';
  status?: 'complete' | 'incomplete';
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
    if (recaptcha.verifier) {
        return; // Already initialized
    }
    const initializeRecaptcha = () => {
        const recaptchaContainer = document.getElementById('recaptcha-container');
        if (recaptchaContainer) {
            try {
                const verifier = new RecaptchaVerifier(auth, recaptchaContainer, {
                    size: 'invisible',
                });

                verifier.render().then(() => {
                    setRecaptcha({ verifier: verifier, isRecaptchaLoading: false });
                }).catch(err => {
                    console.error("reCAPTCHA render error:", err);
                    setRecaptcha({ verifier: null, isRecaptchaLoading: false });
                });
            } catch (e) {
                console.error("Error creating RecaptchaVerifier", e);
                setRecaptcha({ verifier: null, isRecaptchaLoading: false });
            }
        } else {
            // Retry after a short delay if the container isn't in the DOM yet
            setTimeout(initializeRecaptcha, 100);
        }
    };
    
    initializeRecaptcha();

  }, [auth, recaptcha.verifier]);


  const fetchAndSetUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUserAuthState({ user: null, isUserLoading: false, userError: null });
      return;
    }

    if (firebaseUser.isAnonymous) {
        const guestRole = sessionStorage.getItem('guestRole') as AppUser['role'];
        const guestUser: AppUser = {
            uid: firebaseUser.uid,
            email: null,
            displayName: 'Guest',
            phoneNumber: null,
            photoURL: null,
            providerId: 'anonymous',
            isAnonymous: true,
            role: guestRole || 'guest',
            status: 'complete'
        };
        setUserAuthState({ user: guestUser, isUserLoading: false, userError: null });
        return;
    }
    
    setUserAuthState(prevState => ({ ...prevState, isUserLoading: true }));

    try {
      // Force a refresh of the ID token to get the latest custom claims.
      const idTokenResult: IdTokenResult = await firebaseUser.getIdTokenResult(true);
      const userRole = idTokenResult.claims.role as AppUser['role'] | undefined;

      const appUser: AppUser = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName || 'User',
        phoneNumber: firebaseUser.phoneNumber,
        photoURL: firebaseUser.photoURL,
        providerId: firebaseUser.providerId,
        isAnonymous: firebaseUser.isAnonymous,
        role: userRole,
        status: userRole ? 'complete' : 'incomplete',
      };
      
      setUserAuthState({ user: appUser, isUserLoading: false, userError: null });

    } catch (error: any) {
        console.error("FirebaseProvider: User data fetch error:", error);
        setUserAuthState({ user: null, isUserLoading: false, userError: error });
    }
  }, []);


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
        // The fetchAndSetUser function already forces a refresh, so we just call it.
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
