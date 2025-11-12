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
  createdAt: Timestamp | Date; // Allow both for flexibility
  profilePictureUrl?: string; // Add profile picture URL
  enrollment?: string;
  year?: string;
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
    // If auth is still loading, we can't proceed.
    if (isAuthLoading) {
      return null;
    }
    
    // If there's no authenticated user, there's no combined user.
    if (!authUser) {
      return null;
    }

    // If we have an auth user, but the profile is still loading,
    // we can create a partial user object to avoid UI flicker.
    // The dashboard layout will still wait for isUserLoading to be false.
    if (isProfileLoading) {
       return {
        id: authUser.uid,
        isAnonymous: authUser.isAnonymous,
        name: authUser.displayName || 'Loading...',
        email: authUser.email || '',
        role: 'student', // Default or placeholder role
        createdAt: new Date(),
        ...userProfile, // This will be undefined, but it's for structure
      } as CombinedUser;
    }
    
    // If we have an authenticated user and their profile has loaded, combine them.
    if (authUser && userProfile) {
      const baseUser = {
        id: authUser.uid,
        isAnonymous: authUser.isAnonymous,
        name: authUser.displayName || 'Anonymous User',
        email: authUser.email || '',
        createdAt: authUser.metadata.creationTime ? new Date(authUser.metadata.creationTime) : new Date(),
        profilePictureUrl: authUser.photoURL || undefined,
      };

      return {
        ...baseUser,
        ...userProfile, // Profile data takes precedence
        name: userProfile.name || baseUser.name,
        email: userProfile.email || baseUser.email,
        profilePictureUrl: userProfile.profilePictureUrl || baseUser.profilePictureUrl,
      } as CombinedUser;
    }
    
    // If there is an authenticated user, but their profile hasn't loaded (or doesn't exist)
    // return a basic user object. The layout will handle permissions.
    if(authUser) {
        return {
            id: authUser.uid,
            isAnonymous: authUser.isAnonymous,
            name: authUser.displayName || 'User',
            email: authUser.email || '',
            role: 'student', // Fallback role
            createdAt: new Date(),
            profilePictureUrl: authUser.photoURL || undefined
        } as CombinedUser
    }

    return null;

  }, [authUser, userProfile, isAuthLoading, isProfileLoading]);

  return {
    user: combinedUser,
    // The overall loading state is true if auth is loading, or if we have a user but are still fetching their profile.
    isUserLoading: isAuthLoading || (!!authUser && isProfileLoading),
    userError: authError || profileError,
  };
}
