'use client';
import {
  Auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  User,
} from 'firebase/auth';
import { Firestore, doc } from 'firebase/firestore';
import { setDocumentNonBlocking } from './non-blocking-updates';


interface SignUpOptions {
  name: string;
  role: 'student' | 'faculty' | 'admin';
  firestore: Firestore;
  onSuccess?: (user: User) => void;
  onError?: (error: any) => void;
}

interface SignInOptions {
  onSuccess?: () => void;
  onError?: (error: any) => void;
}


/** Initiate email/password sign-up (non-blocking). */
export function initiateEmailSignUp(authInstance: Auth, email: string, password: string, options: SignUpOptions): void {
  const { name, role, firestore, onSuccess, onError } = options;
  
  createUserWithEmailAndPassword(authInstance, email, password)
    .then(async (userCredential) => {
      const newUser = userCredential.user;
      
      // This is the generic user document for role-based access control.
      const userDocRef = doc(firestore, 'users', newUser.uid);
      const userData = {
        id: newUser.uid,
        name: name,
        email: email,
        role: role,
      };
      
      // We still create the /users/{uid} doc for general role management
      setDocumentNonBlocking(userDocRef, userData, { merge: false });

      // Update the user's profile display name in Firebase Auth
      await updateProfile(newUser, { displayName: name });

      if (onSuccess) {
        onSuccess(newUser);
      }
      // The onAuthStateChanged listener in FirebaseProvider will handle the redirect.
    })
    .catch(error => {
      if (onError) {
        onError(error);
      }
    });
}


/** Initiate email/password sign-in (non-blocking). */
export function initiateEmailSignIn(authInstance: Auth, email: string, password: string, options?: SignInOptions): void {
  signInWithEmailAndPassword(authInstance, email, password)
    .then(userCredential => {
        if (options?.onSuccess) {
            options.onSuccess();
        }
    })
    .catch(error => {
        if (options?.onError) {
            options.onError(error);
        }
    });
}
