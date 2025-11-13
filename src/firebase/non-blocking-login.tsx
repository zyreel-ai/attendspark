'use client';
import {
  Auth,
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  User,
} from 'firebase/auth';
import { Firestore, doc } from 'firebase/firestore';
import { setDocumentNonBlocking } from './non-blocking-updates';


interface SignUpOptions {
  name: string;
  role: string;
  firestore: Firestore;
  onSuccess?: (user: User) => void;
  onError?: (error: any) => void;
}


/** Initiate anonymous sign-in (non-blocking). */
export function initiateAnonymousSignIn(authInstance: Auth): void {
  // CRITICAL: Call signInAnonymously directly. Do NOT use 'await signInAnonymously(...)'.
  signInAnonymously(authInstance);
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}

/** Initiate email/password sign-up (non-blocking). */
export function initiateEmailSignUp(authInstance: Auth, email: string, password: string, options: SignUpOptions): void {
  const { name, role, firestore, onSuccess, onError } = options;
  // CRITICAL: Call createUserWithEmailAndPassword and chain .then() and .catch().
  createUserWithEmailAndPassword(authInstance, email, password)
    .then(userCredential => {
      const newUser = userCredential.user;
      
      // Chain the profile updates.
      return updateProfile(newUser, { displayName: name })
        .then(() => {
          // Profile updated, now create the Firestore document.
          const userDocRef = doc(firestore, 'users', newUser.uid);
          const userData = {
            id: newUser.uid,
            name: name,
            email: email,
            role: role,
          };
          // Use non-blocking write for the Firestore doc.
          setDocumentNonBlocking(userDocRef, userData, { merge: false });

          if (onSuccess) {
            onSuccess(newUser);
          }
        });
    })
    .catch(error => {
      if (onError) {
        onError(error);
      }
    });
}


/** Initiate email/password sign-in (non-blocking). */
export function initiateEmailSignIn(authInstance: Auth, email: string, password: string): void {
  // CRITICAL: Call signInWithEmailAndPassword directly. Do NOT use 'await signInWithEmailAndPassword(...)'.
  signInWithEmailAndPassword(authInstance, email, password);
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}
