'use client';

import { doc, serverTimestamp, type Firestore, updateDoc } from 'firebase/firestore';
import { setDoc } from 'firebase/firestore';
import { type UserRole } from './use-user';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Auth, updateProfile } from 'firebase/auth';

type UserProfileCreationData = {
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  phone?: string;
  hallTicketNumber?: string;
  facultyId?: string;
  year?: string;
  section?: string;
  dob?: string;
  gender?: string;
  address?: string;
};

type UserProfileUpdateData = Partial<Omit<UserProfileCreationData, 'email' | 'role'>>;


/**
 * Creates a user profile document in Firestore.
 * This is intended to be called when a new user registers.
 */
export async function createUserProfile(
  firestore: Firestore,
  userId: string,
  data: UserProfileCreationData
) {
  const userProfileRef = doc(firestore, 'users', userId);

  const profileData = {
    ...data,
    id: userId,
    createdAt: serverTimestamp(),
    profileImageUrl: '',
  };
  
  // Using await here to ensure profile creation is complete before proceeding.
  await setDoc(userProfileRef, profileData, { merge: true });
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
    // Non-blocking update is not needed here, await for completion.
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
    // Use a consistent file name for the profile picture to overwrite old ones.
    const storageRef = ref(storage, `profile_images/${user.uid}/profile.jpg`);
  
    // Upload the file
    const snapshot = await uploadBytes(storageRef, file);
  
    // Get the download URL
    const downloadURL = await getDownloadURL(snapshot.ref);
  
    // Update Firebase Auth profile
    await updateProfile(user, { photoURL: downloadURL });
  
    // Update Firestore profile
    const userProfileRef = doc(firestore, 'users', user.uid);
    await updateDoc(userProfileRef, {
      profileImageUrl: downloadURL,
      updatedAt: serverTimestamp(),
    });
  
    return downloadURL;
}
