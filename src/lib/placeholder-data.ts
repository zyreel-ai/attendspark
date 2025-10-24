import { PlaceHolderImages } from './placeholder-images';

export type Uploader = {
  id: string;
  name: string;
  avatarUrl: string;
  imageHint: string;
};

export type Note = {
  id: string;
  title: string;
  subjectName: string; 
  semester: number;
  description: string;
  uploaderName: string; // Denormalized data
  uploaderAvatar: string; // Denormalized data
  uploaderId: string;
  uploadDate: any; // Can be string or Firestore Timestamp
  downloadCount: number;
  viewCount: number;
  status: 'published' | 'draft';
  thumbnailUrl: string;
  thumbnailImageHint?: string; // Optional
  fileUrl: string; 
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  bio?: string;
  college?: string;
  studyField?: string;
  course?: string;
  joinedDate: any;
}


export type FavoriteNote = {
    id: string;
    noteId: string;
    saveDate: any;
    title: string;
    subjectName: string;
    thumbnailUrl: string;
}

export type Comment = {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  createdAt: any;
}


const findImageData = (id: string) => {
    const imageData = PlaceHolderImages.find(img => img.id === id);
    return {
        url: imageData?.imageUrl || '',
        hint: imageData?.imageHint || '',
    }
}

export const mockUser: Uploader = {
  id: 'user-123',
  name: 'Alex Doe',
  avatarUrl: findImageData('profile-pic-1').url,
  imageHint: findImageData('profile-pic-1').hint,
};

// This mock data is becoming inconsistent with the Firestore data model.
// It should be deprecated or updated to reflect the Note type accurately.
// For now, it's used as a fallback in some components.
export const mockNotes: Note[] = [
  // ... mock data entries
];

    