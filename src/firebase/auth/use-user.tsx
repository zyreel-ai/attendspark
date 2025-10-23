'use client';

import { useMemo } from 'react';
import { useDoc, useFirebase, useUser as useAuthUser, useMemoFirebase } from '@/firebase';
import { doc, type DocumentData } from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';

// This is the shape of the user profile data stored in Firestore.
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  college: string;
  joinedDate: any; // Can be Timestamp or Date
  photoURL?: string;
}

// This combines Firebase Auth user data with the Firestore profile data.
export type CombinedUser = UserProfile & {
  isAnonymous: boolean;
};

export interface UseUserResult {
  user: CombinedUser | null;
  isUserLoading: boolean;
  userError: Error | null;
}

/**
 * A custom hook that combines Firebase Authentication state with Firestore user profile data.
 *
 * @returns {UseUserResult} An object containing the combined user data, loading state, and any errors.
 */
export function useUser(): UseUserResult {
  const { firestore } = useFirebase();
  const {
    user: authUser,
    isUserLoading: isAuthLoading,
    userError: authError,
  } = useAuthUser();

  // Create a memoized document reference to the user's profile in Firestore.
  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return doc(firestore, 'users', authUser.uid);
  }, [firestore, authUser]);

  // Use the useDoc hook to fetch the user profile data.
  const {
    data: userProfile,
    isLoading: isProfileLoading,
    error: profileError,
  } = useDoc<UserProfile>(userProfileRef);

  // Combine the auth user and profile data, giving precedence to profile data.
  const combinedUser = useMemo((): CombinedUser | null => {
    if (!authUser) return null;
    
    // If we have a profile, combine it with auth data
    if (userProfile) {
      return {
        ...userProfile,
        isAnonymous: authUser.isAnonymous,
        // Ensure name and email from profile take precedence
        name: userProfile.name || authUser.displayName || 'Anonymous',
        email: userProfile.email || authUser.email || '',
        photoURL: userProfile.photoURL || authUser.photoURL || undefined,
      };
    }

    // If there's no profile yet (e.g., during sign-up), create a fallback from auth data.
    return {
      id: authUser.uid,
      name: authUser.displayName || 'Anonymous User',
      email: authUser.email || '',
      college: '', // Not available in auth data
      joinedDate: authUser.metadata.creationTime
        ? new Date(authUser.metadata.creationTime)
        : new Date(),
      isAnonymous: authUser.isAnonymous,
      photoURL: authUser.photoURL || undefined,
    };
  }, [authUser, userProfile]);

  return {
    user: combinedUser,
    isUserLoading: isAuthLoading || isProfileLoading,
    userError: authError || profileError,
  };
}
