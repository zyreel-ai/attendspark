'use client';

import { useMemo } from 'react';
import { useDoc, useFirestore, useUser as useAuthUser, useMemoFirebase } from '@/firebase';
import { doc, type Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'faculty' | 'admin' | 'hod';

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
      createdAt: authUser.metadata.creationTime ? new Date(authUser.metadata.creationTime) : new Date(),
    };

    // If the profile has loaded, merge it, giving profile data precedence.
    if (userProfile) {
      return {
        ...baseUser,
        ...userProfile,
        name: userProfile.name || baseUser.name,
        email: userProfile.email || baseUser.email,
      } as CombinedUser;
    }

    // If profile is not loaded yet but we have an auth user, we can't return a combined user with a role
    // Returning null will keep the app in a loading state until the profile (with role) is fetched.
    return null;

  }, [authUser, userProfile, isProfileLoading]);

  return {
    user: combinedUser,
    isUserLoading: isAuthLoading || (authUser && isProfileLoading),
    userError: authError || profileError,
  };
}
