'use client';

import React, { createContext, useContext, ReactNode, useMemo, useState, useEffect, useCallback } from 'react';
import { FirebaseApp } from 'firebase/app';
import { Firestore, doc, getDoc } from 'firebase/firestore';
import { Auth, User, onAuthStateChanged, RecaptchaVerifier } from 'firebase/auth';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener'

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

interface RecaptchaState {
    verifier: RecaptchaVerifier | null;
    isLoading: boolean;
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

  const [recaptcha, setRecaptcha] = useState<RecaptchaState>({
      verifier: null,
      isLoading: true,
  });

  // Effect to initialize RecaptchaVerifier once
  useEffect(() => {
    if (auth && !recaptcha.verifier) {
      const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
      });
      // Render it once, as it can't be rendered again
      verifier.render()
        .then(() => setRecaptcha({ verifier, isLoading: false }))
        .catch(err => {
            console.error("reCAPTCHA render error:", err);
            setRecaptcha({ verifier: null, isLoading: false });
        });
    } else if (!auth) {
        setRecaptcha({ verifier: null, isLoading: false });
    }
  }, [auth, recaptcha.verifier]);


  const fetchAndSetUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUserAuthState({ user: null, isUserLoading: false, userError: null });
      return;
    }
    
    // This function creates a safe, serializable user object for our app's state.
    // It correctly wraps the getIdToken method.
    const createSafeUser = (role?: AppUser['role'], status?: AppUser['status'], firestoreData: any = {}): AppUser => {
        return {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firestoreData.name || firebaseUser.displayName || 'User',
          phoneNumber: firebaseUser.phoneNumber,
          photoURL: firebaseUser.photoURL,
          providerId: firebaseUser.providerId,
          role: role,
          status: status,
          getIdToken: (forceRefresh?: boolean) => firebaseUser.getIdToken(forceRefresh),
        };
    };

    try {
      const userDocRef = doc(firestore, "users", firebaseUser.uid);
      const docSnap = await getDoc(userDocRef);
      
      if (docSnap.exists()) {
        const userData = docSnap.data();
        const updatedUser = createSafeUser(userData.role, 'complete', userData);
        setUserAuthState({ user: updatedUser, isUserLoading: false, userError: null });
      } else {
        // User document doesn't exist. This means onboarding is incomplete.
        const incompleteUser = createSafeUser(undefined, 'incomplete');
        setUserAuthState({ user: incompleteUser, isUserLoading: false, userError: null });
      }
    } catch (error: any) {
        console.error("FirebaseProvider: User document fetch error:", error);
        const fallbackUser = createSafeUser(undefined, 'incomplete');
        setUserAuthState({ user: fallbackUser, isUserLoading: false, userError: error });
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
      recaptcha: recaptcha,
      user: userAuthState.user,
      isUserLoading: userAuthState.isUserLoading,
      userError: userAuthState.userError,
      refreshUser,
    };
  }, [firebaseApp, firestore, auth, userAuthState, recaptcha, refreshUser]);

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

/** Hook to get the global RecaptchaVerifier instance and its loading state. */
export const useRecaptchaVerifier = (): RecaptchaState => {
    const { recaptcha } = useFirebaseContext();
    return recaptcha;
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
