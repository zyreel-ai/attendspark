'use client';

import { useMemo } from 'react';
import { useDoc, useFirestore, useUser as useAuthUser, useMemoFirebase } from '@/firebase';
import { doc, type Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'faculty' | 'admin' | 'fee-management';

// This is the shape of the user profile data stored in Firestore.
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  phone?: string;
  createdAt: Timestamp; 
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
    // If we have an authenticated user and their profile has loaded, combine them.
    if (authUser && userProfile) {
      const baseUser = {
        id: authUser.uid,
        isAnonymous: authUser.isAnonymous,
        name: authUser.displayName || 'Anonymous User',
        email: authUser.email || '',
        createdAt: authUser.metadata.creationTime ? new Date(authUser.metadata.creationTime) : new Date(),
      };

      return {
        ...baseUser,
        ...userProfile, // Profile data takes precedence
        name: userProfile.name || baseUser.name,
        email: userProfile.email || baseUser.email,
      } as CombinedUser;
    }
    
    // If auth is still loading, or if the profile is loading for an authenticated user,
    // we are not ready. Return null to indicate a loading state.
    if (isAuthLoading || (authUser && isProfileLoading)) {
      return null;
    }

    // If there is no authenticated user, or if the profile failed to load, return null.
    return null;

  }, [authUser, userProfile, isAuthLoading, isProfileLoading]);

  return {
    user: combinedUser,
    // The overall loading state is true if auth is loading, or if we have a user but are still fetching their profile.
    isUserLoading: isAuthLoading || (!!authUser && isProfileLoading),
    userError: authError || profileError,
  };
}
