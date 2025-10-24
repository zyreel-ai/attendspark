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
import { Loader2, Plus, ArrowUp, Send, FileCheck } from 'lucide-react';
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
import { Switch } from './ui/switch';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';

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
  isDraft: z.boolean().default(false),
});

export default function UploadForm() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      subject: '',
      semester: 1,
      description: '',
      isDraft: false,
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
    
    const file = values.file[0];
    if (!file) {
      toast({
        title: 'Error',
        description: 'No file selected.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    toast({
        title: 'Uploading...',
        description: 'Your note is being uploaded in the background.',
    });

    try {
        // Step 1: Upload the file to Firebase Storage
        const storage = getStorage();
        const storageRef = ref(storage, `notes/${user.id}/${Date.now()}_${file.name}`);
        
        // Non-blocking upload
        uploadBytes(storageRef, file).then(snapshot => {
            getDownloadURL(snapshot.ref).then(fileUrl => {
                 // Step 2: Add the note metadata to Firestore (non-blocking)
                const notesCollectionRef = collection(firestore, 'notes');
                
                const noteData = {
                    title: values.title,
                    subjectName: values.subject,
                    semester: values.semester,
                    description: values.description,
                    fileUrl: fileUrl,
                    thumbnailUrl: `https://picsum.photos/seed/${Math.random()}/400/225`,
                    thumbnailImageHint: 'note document',
                    uploadDate: serverTimestamp(),
                    downloadCount: 0,
                    viewCount: 0,
                    uploaderId: user.id,
                    uploaderName: user.name,
                    uploaderAvatar: user.photoURL || '',
                    status: values.isDraft ? 'draft' : 'published',
                };
                
                addDocumentNonBlocking(notesCollectionRef, noteData)
                    .then((docRef) => {
                        toast({
                            title: 'Success!',
                            description: `Your note "${values.title}" has been uploaded.`,
                        });
                         // Redirect immediately after starting the upload
                        router.push(`/notes/${docRef.id}`);
                    })
                    .catch(dbError => {
                         console.error('Firestore write failed:', dbError);
                        toast({
                            title: 'Database Error',
                            description: 'Could not save note details. Please try again.',
                            variant: 'destructive',
                        });
                    });
            }).catch(urlError => {
                console.error('Failed to get download URL:', urlError);
                toast({
                    title: 'Storage Error',
                    description: 'Could not get file URL. Please try again.',
                    variant: 'destructive',
                });
            })
        }).catch(uploadError => {
            console.error('Upload failed:', uploadError);
            toast({
                title: 'Upload Error',
                description: 'Could not upload the file. Please try again.',
                variant: 'destructive',
            });
        }).finally(() => {
             // This will run regardless of success or failure of the background upload.
             setIsSubmitting(false);
        });

        // Reset form and redirect immediately, letting uploads happen in the background.
        form.reset();

    } catch (error: any) {
      // This catch block is for immediate errors, e.g., invalid form data, though Zod should prevent this.
      console.error('Immediate submission error:', error);
      toast({
        title: 'Submission Error',
        description: error.message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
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
                    <Input placeholder="e.g. Introduction to Calculus" {...field} disabled={isSubmitting} />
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
                      <Input placeholder="e.g. Computer Science" {...field} disabled={isSubmitting} />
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
                      <Input type="number" min="1" max="10" {...field} disabled={isSubmitting} />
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
                      disabled={isSubmitting}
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
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormDescription>
                    Upload a PDF, image, or Word document.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isDraft"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                    <FormLabel>Save as Draft</FormLabel>
                    <FormDescription>
                      If checked, the note will only be visible to you.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isSubmitting}
                    />
                  </FormControl>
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
                  <FileCheck className="mr-2 h-4 w-4" /> {form.getValues("isDraft") ? "Save Draft" : "Publish Note"}
                </>
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
