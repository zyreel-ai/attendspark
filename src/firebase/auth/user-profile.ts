'use client';

import { doc, serverTimestamp, type Firestore, updateDoc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { type UserRole } from './use-user';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Auth, updateProfile } from 'firebase/auth';


type UserProfileCreationData = {
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  phone?: string;
  enrollment?: string;
  year?: string;
};

type UserProfileUpdateData = Partial<Pick<UserProfileCreationData, 'name' | 'phone' | 'department' | 'year'>>;


/**
 * Creates a user profile document in Firestore.
 * This is intended to be called when a new user registers.
 */
export function createUserProfile(
  firestore: Firestore,
  userId: string,
  data: UserProfileCreationData
) {
  const userProfileRef = doc(firestore, 'users', userId);

  const profileData = {
    ...data,
    id: userId,
    createdAt: serverTimestamp(),
  };

  setDocumentNonBlocking(userProfileRef, profileData, { merge: true });
}

/**
 * Updates a user profile document in Firestore.
 */
export async function updateUserProfile(
    firestore: Firestore,
    userId: string,
    data: UserProfileUpdateData
  ) {
    const userProfileRef = doc(firestore, 'users', userId);
    await updateDoc(userProfileRef, {
        ...data,
        updatedAt: serverTimestamp(),
    });
}


/**
 * Uploads a profile picture to Firebase Storage and updates the user's profile.
 * @param auth The Firebase Auth instance.
 * @param firestore The Firestore instance.
 * @param file The image file to upload.
 */
export async function uploadProfilePicture(
    auth: Auth,
    firestore: Firestore,
    file: File
  ) {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('You must be logged in to upload a profile picture.');
    }
  
    if (!file.type.startsWith('image/')) {
        throw new Error('File is not an image.');
    }
  
    const storage = getStorage();
    // Use a consistent file name for the profile picture.
    const storageRef = ref(storage, `uploads/${user.uid}/profile-picture`);
  
    // Upload the file
    const snapshot = await uploadBytes(storageRef, file);
  
    // Get the download URL
    const downloadURL = await getDownloadURL(snapshot.ref);
  
    // Update Firebase Auth profile
    await updateProfile(user, { photoURL: downloadURL });
  
    // Update Firestore profile
    const userProfileRef = doc(firestore, 'users', user.uid);
    await updateDoc(userProfileRef, {
      profilePictureUrl: downloadURL,
      updatedAt: serverTimestamp(),
    });
  
    return downloadURL;
}
