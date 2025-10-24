'use client';

import { useMemo } from 'react';
import { useDoc, useFirestore, useAuthUser, useMemoFirebase } from '@/firebase';
import { doc, type DocumentData, Timestamp } from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';

// This is the shape of the user profile data stored in Firestore.
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  joinedDate: Timestamp; // Standardize on Firestore Timestamp
  photoURL?: string;
  bio?: string;
  college?: string;
  studyField?: string;
  course?: string;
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
  const firestore = useFirestore();
  const {
    user: authUser,
    isUserLoading: isAuthLoading,
    userError: authError,
  } = useAuthUser();

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return doc(firestore, 'users', authUser.uid);
  }, [firestore, authUser]);

  const {
    data: userProfile,
    isLoading: isProfileLoading,
    error: profileError,
  } = useDoc<UserProfile>(userProfileRef);

  const combinedUser = useMemo((): CombinedUser | null => {
    // If we are loading auth or profile, and don't have a user yet, we are not ready.
    if (!authUser || (isProfileLoading && !userProfile) ) {
        return null;
    }
    
    // Once we have an auth user, we can create a base object.
    const baseUser = {
      id: authUser.uid,
      isAnonymous: authUser.isAnonymous,
      name: authUser.displayName || 'Anonymous User',
      email: authUser.email || '',
      photoURL: authUser.photoURL || undefined,
      joinedDate: authUser.metadata.creationTime ? Timestamp.fromDate(new Date(authUser.metadata.creationTime)) : Timestamp.now(),
    };

    // If the profile has loaded, merge it, giving profile data precedence.
    if (userProfile) {
      return {
        ...baseUser,
        ...userProfile,
        name: userProfile.name || baseUser.name,
        email: userProfile.email || baseUser.email,
        photoURL: userProfile.photoURL || baseUser.photoURL,
      };
    }

    // If profile is not loaded yet but we have an auth user, return the base representation.
    // This prevents UI flicker where the user temporarily has no name.
    return baseUser as CombinedUser;

  }, [authUser, userProfile, isProfileLoading]);

  return {
    user: combinedUser,
    // The overall loading state is true if we are loading auth OR if we are loading the profile
    // and haven't got a combined user object yet.
    isUserLoading: isAuthLoading || (isProfileLoading && !combinedUser),
    userError: authError || profileError,
  };
}
