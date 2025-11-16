'use client';

import React, { createContext, useContext, ReactNode, useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { FirebaseApp } from 'firebase/app';
import { Firestore, doc, getDoc } from 'firebase/firestore';
import { Auth, User, onAuthStateChanged, RecaptchaVerifier } from 'firebase/auth';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener'

// Define a user type that includes the custom 'role' field
export type AppUser = User & {
  displayName: string; // Ensure displayName is always a string
  role?: 'student' | 'faculty' | 'admin';
  status?: 'complete' | 'incomplete';
};


interface FirebaseProviderProps {
  children: ReactNode;
  firebaseApp: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
}

// Internal state for user authentication
interface UserAuthState {
  user: AppUser | null;
  isUserLoading: boolean;
  userError: Error | null;
}

// Combined state for the Firebase context
export interface FirebaseContextState extends UserAuthState {
  areServicesAvailable: boolean; // True if core services (app, firestore, auth instance) are provided
  firebaseApp: FirebaseApp | null;
  firestore: Firestore | null;
  auth: Auth | null; // The Auth service instance
  getRecaptchaVerifier: () => RecaptchaVerifier | null;
  refreshUser: () => Promise<void>; // Function to manually refresh user data
}

// Return type for useUser() - specific to user auth state
export interface UserHookResult extends UserAuthState {
  refreshUser: () => Promise<void>;
}

// React Context
export const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);

/**
 * FirebaseProvider manages and provides Firebase services and user authentication state.
 */
export const FirebaseProvider: React.FC<FirebaseProviderProps> = ({
  children,
  firebaseApp,
  firestore,
  auth,
}) => {
  const [userAuthState, setUserAuthState] = useState<UserAuthState>({
    user: null,
    isUserLoading: true, // Start loading until first auth event
    userError: null,
  });

  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  // Effect to initialize RecaptchaVerifier once
  useEffect(() => {
    if (auth && !recaptchaVerifierRef.current) {
      recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
      });
      // Render it once, as it can't be rendered again
      recaptchaVerifierRef.current.render().catch(console.error);
    }
    // No cleanup function needed here as we want it to persist for the app's lifetime
  }, [auth]);

  const getRecaptchaVerifier = useCallback(() => {
    return recaptchaVerifierRef.current;
  }, []);


  const fetchAndSetUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUserAuthState({ user: null, isUserLoading: false, userError: null });
      return;
    }
    
    try {
      const userDocRef = doc(firestore, "users", firebaseUser.uid);
      const docSnap = await getDoc(userDocRef);

      if (docSnap.exists()) {
        const userData = docSnap.data();
        const updatedUser: AppUser = {
          ...firebaseUser,
          displayName: userData.name || firebaseUser.displayName || 'User', // Prioritize Firestore name
          role: userData.role,
          status: 'complete',
        };
        setUserAuthState({ user: updatedUser, isUserLoading: false, userError: null });
      } else {
        // User document doesn't exist. This means onboarding is incomplete.
        const incompleteUser: AppUser = {
            ...firebaseUser,
            displayName: firebaseUser.displayName || 'User',
            role: undefined,
            status: 'incomplete',
        };
        setUserAuthState({ user: incompleteUser, isUserLoading: false, userError: null });
      }
    } catch (error: any) {
        console.error("FirebaseProvider: User document fetch error:", error);
        // Set user with auth data even if firestore fails
        setUserAuthState({ user: { ...firebaseUser, displayName: firebaseUser.displayName || 'User' } as AppUser, isUserLoading: false, userError: error });
    }
  }, [firestore]);


  // Effect to subscribe to Firebase auth state changes
  useEffect(() => {
    if (!auth || !firestore) { 
      setUserAuthState({ user: null, isUserLoading: false, userError: new Error("Auth or Firestore service not provided.") });
      return;
    }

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
  }, [auth, firestore, fetchAndSetUser]);

  const refreshUser = useCallback(async () => {
    if (auth.currentUser) {
        // This will force a re-fetch of the user document and auth state
        await auth.currentUser.reload();
        await fetchAndSetUser(auth.currentUser);
    }
  }, [auth, fetchAndSetUser]);

  // Memoize the context value
  const contextValue = useMemo((): FirebaseContextState => {
    const servicesAvailable = !!(firebaseApp && firestore && auth);
    return {
      areServicesAvailable: servicesAvailable,
      firebaseApp: servicesAvailable ? firebaseApp : null,
      firestore: servicesAvailable ? firestore : null,
      auth: servicesAvailable ? auth : null,
      getRecaptchaVerifier,
      user: userAuthState.user,
      isUserLoading: userAuthState.isUserLoading,
      userError: userAuthState.userError,
      refreshUser,
    };
  }, [firebaseApp, firestore, auth, userAuthState, refreshUser, getRecaptchaVerifier]);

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
        throw new Error('useFirebaseContext must be used within a FirebaseProvider.');
    }
    return context;
}


/** Hook to access Firebase Auth instance. */
export const useAuth = (): Auth => {
  const { auth } = useFirebaseContext();
   if (!auth) {
    throw new Error('Firebase Auth not available. Check FirebaseProvider props.');
  }
  return auth;
};

/** Hook to access Firestore instance. */
export const useFirestore = (): Firestore => {
  const { firestore } = useFirebaseContext();
  if (!firestore) {
    throw new Error('Firebase Firestore not available. Check FirebaseProvider props.');
  }
  return firestore;
};

/** Hook to access Firebase App instance. */
export const useFirebaseApp = (): FirebaseApp => {
  const { firebaseApp } = useFirebaseContext();
  if (!firebaseApp) {
    throw new Error('Firebase App not available. Check FirebaseProvider props.');
  }
  return firebaseApp;
};

/** Hook to get the global RecaptchaVerifier instance. */
export const useRecaptchaVerifier = (): (() => RecaptchaVerifier | null) => {
    const { getRecaptchaVerifier } = useFirebaseContext();
    return getRecaptchaVerifier;
}


/**
 * Hook specifically for accessing the authenticated user's state.
 * This provides the User object, loading status, and any auth errors.
 * @returns {UserHookResult} Object with user, isUserLoading, userError, and a refresh function.
 */
export const useUser = (): UserHookResult => {
  const { user, isUserLoading, userError, refreshUser } = useFirebaseContext();
  return { user, isUserLoading, userError, refreshUser };
};
