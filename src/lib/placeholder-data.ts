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
  subjectName: string; // Changed from subject to subjectName
  semester: number;
  description: string;
  uploaderName: string; // Denormalized data
  uploaderAvatar: string; // Denormalized data
  uploaderId: string;
  uploadDate: any; // Can be string or Firestore Timestamp
  downloadCount: number;
  thumbnailUrl: string;
  thumbnailImageHint?: string; // Optional
  fileUrl: string; 
  savedDate?: string;
};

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
export const mockNotes = [
  // ... mock data entries
];
