'use client';

import { useMemo } from 'react';
import { useDoc, useFirestore, useUser as useAuthUser, useMemoFirebase } from '@/firebase';
import { doc, type Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'faculty' | 'admin';

// This is the shape of the user profile data stored in Firestore.
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  phone?: string;
  createdAt: Timestamp | Date; // Allow both for flexibility
  profileImageUrl?: string; 
  rollNumber?: string;
  hallTicketNumber?: string;
  facultyId?: string;
  year?: string;
  section?: string;
  dob?: string;
  gender?: string;
  address?: string;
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
    if (isAuthLoading) {
      return null;
    }
    
    if (!authUser) {
      return null;
    }

    if (isProfileLoading) {
       return {
        id: authUser.uid,
        isAnonymous: authUser.isAnonymous,
        name: authUser.displayName || 'Loading...',
        email: authUser.email || '',
        role: 'student', // Default or placeholder role
        createdAt: new Date(),
        ...userProfile,
      } as CombinedUser;
    }
    
    if (authUser && userProfile) {
      const baseUser = {
        id: authUser.uid,
        isAnonymous: authUser.isAnonymous,
        name: authUser.displayName || 'Anonymous User',
        email: authUser.email || '',
        createdAt: authUser.metadata.creationTime ? new Date(authUser.metadata.creationTime) : new Date(),
        profileImageUrl: authUser.photoURL || undefined,
      };

      return {
        ...baseUser,
        ...userProfile,
        name: userProfile.name || baseUser.name,
        email: userProfile.email || baseUser.email,
        profileImageUrl: userProfile.profileImageUrl || baseUser.profileImageUrl,
      } as CombinedUser;
    }
    
    if(authUser) {
        return {
            id: authUser.uid,
            isAnonymous: authUser.isAnonymous,
            name: authUser.displayName || 'User',
            email: authUser.email || '',
            role: 'student', 
            createdAt: new Date(),
            profileImageUrl: authUser.photoURL || undefined
        } as CombinedUser
    }

    return null;

  }, [authUser, userProfile, isAuthLoading, isProfileLoading]);

  return {
    user: combinedUser,
    isUserLoading: isAuthLoading || (!!authUser && isProfileLoading),
    userError: authError || profileError,
  };
}
