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
  subject: string;
  semester: number;
  description: string;
  uploader: Uploader;
  uploadDate: any; // Can be string or Firestore Timestamp
  downloadCount: number;
  thumbnailUrl: string;
  thumbnailImageHint: string;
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

export const mockNotes: Note[] = [
  {
    id: 'note-1',
    title: 'Calculus I Cheat Sheet',
    subject: 'Mathematics',
    semester: 1,
    description: 'A comprehensive cheat sheet covering all major topics in first-semester calculus, from limits to integrals.',
    uploader: { ...mockUser, name: 'Jane Smith', id: 'user-001', avatarUrl: findImageData('profile-pic-1').url, imageHint: findImageData('profile-pic-1').hint },
    uploadDate: '2024-05-10',
    downloadCount: 1254,
    thumbnailUrl: findImageData('note-thumb-1').url,
    thumbnailImageHint: findImageData('note-thumb-1').hint,
    fileUrl: findImageData('note-thumb-1').url,
  },
  {
    id: 'note-2',
    title: 'World War II Summary',
    subject: 'History',
    semester: 3,
    description: 'Detailed notes on the key events, figures, and consequences of World War II.',
    uploader: { ...mockUser, name: 'John Peterson', id: 'user-002', avatarUrl: findImageData('profile-pic-1').url, imageHint: findImageData('profile-pic-1').hint },
    uploadDate: '2024-05-01',
    downloadCount: 982,
    thumbnailUrl: findImageData('note-thumb-2').url,
    thumbnailImageHint: findImageData('note-thumb-2').hint,
    fileUrl: findImageData('note-thumb-2').url,
  },
  {
    id: 'note-3',
    title: 'Organic Chemistry Reactions',
    subject: 'Chemistry',
    semester: 4,
    description: 'A visual guide to the most common reactions in organic chemistry, with mechanisms and examples.',
    uploader: { ...mockUser, name: 'Emily White', id: 'user-003', avatarUrl: findImageData('profile-pic-1').url, imageHint: findImageData('profile-pic-1').hint },
    uploadDate: '2024-04-28',
    downloadCount: 876,
    thumbnailUrl: findImageData('note-thumb-3').url,
    thumbnailImageHint: findImageData('note-thumb-3').hint,
    fileUrl: findImageData('note-thumb-3').url,
  },
  {
    id: 'note-4',
    title: 'The Great Gatsby: Character Analysis',
    subject: 'Literature',
    semester: 2,
    description: 'In-depth analysis of the main characters in F. Scott Fitzgerald\'s classic novel.',
    uploader: { ...mockUser, name: 'Michael Brown', id: 'user-004', avatarUrl: findImageData('profile-pic-1').url, imageHint: findImageData('profile-pic-1').hint },
    uploadDate: '2024-04-15',
    downloadCount: 765,
    thumbnailUrl: findImageData('note-thumb-4').url,
    thumbnailImageHint: findImageData('note-thumb-4').hint,
    fileUrl: findImageData('note-thumb-4').url,
  },
  {
    id: 'note-5',
    title: 'Intro to Quantum Physics',
    subject: 'Physics',
    semester: 5,
    description: 'Beginner-friendly introduction to the core concepts of quantum mechanics. Easy to understand.',
    uploader: { ...mockUser, name: 'Sarah Green', id: 'user-005', avatarUrl: findImageData('profile-pic-1').url, imageHint: findImageData('profile-pic-1').hint },
    uploadDate: '2024-05-12',
    downloadCount: 543,
    thumbnailUrl: findImageData('note-thumb-5').url,
    thumbnailImageHint: findImageData('note-thumb-5').hint,
    fileUrl: findImageData('note-thumb-5').url,
  },
  {
    id: 'note-6',
    title: 'Cellular Respiration Explained',
    subject: 'Biology',
    semester: 2,
    description: 'A clear and concise breakdown of glycolysis, the Krebs cycle, and oxidative phosphorylation.',
    uploader: { ...mockUser, name: 'David Black', id: 'user-006', avatarUrl: findImageData('profile-pic-1').url, imageHint: findImageData('profile-pic-1').hint },
    uploadDate: '2024-05-11',
    downloadCount: 432,
    thumbnailUrl: findImageData('note-thumb-6').url,
    thumbnailImageHint: findImageData('note-thumb-6').hint,
    fileUrl: findImageData('note-thumb-6').url,
  },
  {
    id: 'note-7',
    title: 'Data Structures in Python',
    subject: 'Computer Science',
    semester: 3,
    description: 'Implementation and analysis of common data structures like arrays, linked lists, stacks, and queues.',
    uploader: { ...mockUser, name: 'Chris Taylor', id: 'user-007', avatarUrl: findImageData('profile-pic-1').url, imageHint: findImageData('profile-pic-1').hint },
    uploadDate: '2024-05-09',
    downloadCount: 1502,
    thumbnailUrl: findImageData('note-thumb-7').url,
    thumbnailImageHint: findImageData('note-thumb-7').hint,
    fileUrl: findImageData('note-thumb-7').url,
  },
  {
    id: 'note-8',
    title: 'Renaissance Art Movements',
    subject: 'Art History',
    semester: 4,
    description: 'An overview of the major artists and movements of the Italian and Northern Renaissance.',
    uploader: { ...mockUser, name: 'Jessica Miller', id: 'user-008', avatarUrl: findImageData('profile-pic-1').url, imageHint: findImageData('profile-pic-1').hint },
    uploadDate: '2024-05-05',
    downloadCount: 399,
    thumbnailUrl: findImageData('note-thumb-8').url,
    thumbnailImageHint: findImageData('note-thumb-8').hint,
    fileUrl: findImageData('note-thumb-8').url,
  },
];
