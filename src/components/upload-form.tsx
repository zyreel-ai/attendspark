'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  addDoc,
  collection,
  serverTimestamp,
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './ui/card';
import { useFirestore } from '@/firebase';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';

const formSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters.'),
  subject: z.string().min(2, 'Subject must be at least 2 characters.'),
  semester: z.coerce
    .number()
    .min(1, 'Semester must be at least 1.')
    .max(10, 'Semester can be at most 10.'),
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters.')
    .max(200, 'Description must be at most 200 characters.'),
  file: z.any().refine((files) => files?.length === 1, 'File is required.'),
});

const uploadFile = async (file: File, userId: string): Promise<string> => {
    const storage = getStorage();
    const storageRef = ref(storage, `notes/${userId}/${Date.now()}_${file.name}`);
    
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);
    
    return downloadURL;
};

export default function UploadForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const router = useRouter();


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      subject: '',
      semester: 1,
      description: '',
    },
  });

  const fileRef = form.register('file');

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user || !firestore) {
      toast({
        title: 'Error',
        description: 'You must be logged in to upload a note.',
        variant: 'destructive',
      });
      return;
    }
    
    setIsSubmitting(true);

    const file = values.file[0];
    if (!file) {
      toast({
        title: 'Error',
        description: 'No file selected.',
        variant: 'destructive',
      });
      setIsSubmitting(false);
      return;
    }

    try {
        const fileUrl = await uploadFile(file, user.id);

        const notesCollectionRef = collection(firestore, 'notes');
        await addDoc(notesCollectionRef, {
            title: values.title,
            subjectName: values.subject,
            semester: values.semester,
            description: values.description,
            fileUrl: fileUrl,
            thumbnailUrl: 'https://picsum.photos/seed/notethumb/400/225',
            thumbnailImageHint: 'note document',
            uploadDate: serverTimestamp(),
            downloadCount: 0,
            viewCount: 0,
            uploaderId: user.id,
            uploaderName: user.name,
            uploaderAvatar: user.photoURL || '',
            status: 'published',
        });

        toast({
            title: 'Success!',
            description: 'Your note has been uploaded.',
        });
        
        router.push(`/dashboard`);
        form.reset();

    } catch (error) {
      console.error('Upload failed:', error);
      toast({
        title: 'Upload Error',
        description: 'Could not upload the note. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload New Note</CardTitle>
        <CardDescription>
          Fill in the details and choose a file to share with the community.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Introduction to Calculus" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-6 md:grid-cols-2">
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Computer Science" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="semester"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Semester</FormLabel>
                    <FormControl>
                      <Input type="number" min="1" max="10" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Short Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Briefly describe what these notes are about."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="file"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note File</FormLabel>
                  <FormControl>
                    <Input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                      {...fileRef}
                    />
                  </FormControl>
                  <FormDescription>
                    Upload a PDF, image, or Word document.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" /> Upload Note
                </>
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
