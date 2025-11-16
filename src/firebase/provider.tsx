'use client';

import React, { createContext, useContext, ReactNode, useMemo, useState, useEffect, useCallback, useRef } from 'react';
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
  // We explicitly avoid including the full Firebase User object to prevent issues.
  // Add other methods like getIdToken if you need them, wrapping the original user object's method.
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

// Combined state for the Firebase context
export interface FirebaseContextState extends UserAuthState {
  areServicesAvailable: boolean; // True if core services (app, firestore, auth instance) are provided
  firebaseApp: FirebaseApp | null;
  firestore: Firestore | null;
  auth: Auth | null; // The Auth service instance
  recaptchaVerifier: RecaptchaVerifier | null;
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

  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);

  // Effect to initialize RecaptchaVerifier once
  useEffect(() => {
    if (auth && !recaptchaVerifier) {
      const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
      });
      // Render it once, as it can't be rendered again
      verifier.render().catch(console.error);
      setRecaptchaVerifier(verifier);
    }
  }, [auth, recaptchaVerifier]);


  const fetchAndSetUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUserAuthState({ user: null, isUserLoading: false, userError: null });
      return;
    }
    
    try {
      const userDocRef = doc(firestore, "users", firebaseUser.uid);
      const docSnap = await getDoc(userDocRef);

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
      }
      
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
        // Fallback to a safe user object even if firestore fails
        const safeUserOnError: AppUser = {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || 'User',
            phoneNumber: firebaseUser.phoneNumber,
            photoURL: firebaseUser.photoURL,
            providerId: firebaseUser.providerId,
            role: undefined,
            status: 'incomplete', // Assume incomplete if we can't verify role
            getIdToken: (forceRefresh?: boolean) => firebaseUser.getIdToken(forceRefresh),
        };
        setUserAuthState({ user: safeUserOnError, isUserLoading: false, userError: error });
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
      recaptchaVerifier,
      user: userAuthState.user,
      isUserLoading: userAuthState.isUserLoading,
      userError: userAuthState.userError,
      refreshUser,
    };
  }, [firebaseApp, firestore, auth, userAuthState, recaptchaVerifier, refreshUser]);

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
export const useRecaptchaVerifier = (): RecaptchaVerifier | null => {
    const { recaptchaVerifier } = useFirebaseContext();
    return recaptchaVerifier;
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
