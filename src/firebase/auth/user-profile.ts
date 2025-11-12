'use client';

import {
  doc,
  serverTimestamp,
  type Firestore,
} from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { type UserRole } from './use-user';

type UserProfileData = {
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  phone?: string;
  enrollment?: string;
  year?: string;
};

/**
 * Creates a user profile document in Firestore.
 * This is intended to be called when a new user registers.
 */
export function createUserProfile(
  firestore: Firestore,
  userId: string,
  data: UserProfileData
) {
  const userProfileRef = doc(firestore, 'users', userId);

  const profileData = {
    ...data,
    id: userId,
    createdAt: serverTimestamp(),
  };

  // Uses a non-blocking write to avoid delaying the UI.
  setDocumentNonBlocking(userProfileRef, profileData, { merge: true });
}
