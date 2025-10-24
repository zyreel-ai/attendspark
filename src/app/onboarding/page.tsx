'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useUser } from '@/firebase/auth/use-user';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFirestore } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Logo from '@/components/logo';

const profileFormSchema = z.object({
  name: z.string().min(2, {
    message: 'Name must be at least 2 characters.',
  }),
  bio: z.string().max(160, { message: 'Bio must not be longer than 160 characters.' }).optional(),
  college: z.string().min(1, 'College/University is required.'),
  studyField: z.string().min(1, 'Field of Study is required.'),
  course: z.string().min(1, 'Course/Program is required.'),
  photo: z.any().optional(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function OnboardingPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: '',
      bio: '',
      college: '',
      studyField: '',
      course: '',
    },
  });

  const photoRef = form.register('photo');

  useEffect(() => {
    if (user) {
      form.reset({
        name: user.name || '',
        bio: user.bio || '',
        college: user.college || '',
        studyField: user.studyField || '',
        course: user.course || '',
      });
      if(user.photoURL) {
          setPhotoPreview(user.photoURL);
      }
    }
  }, [user, form]);
  
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            setPhotoPreview(reader.result as string);
        }
        reader.readAsDataURL(file);
    }
  }

  async function onSubmit(data: ProfileFormValues) {
    if (!user || !firestore) {
      toast({ title: "Error", description: "User not found. Please log in again.", variant: "destructive" });
      router.push('/login');
      return;
    }
    setIsSubmitting(true);
    try {
      const userDocRef = doc(firestore, 'users', user.id);
      let photoURL = user.photoURL;

      const photoFile = data.photo?.[0];
      if (photoFile) {
        const storage = getStorage();
        const storageRef = ref(storage, `avatars/${user.id}/${photoFile.name}`);
        const uploadTask = await uploadBytes(storageRef, photoFile);
        photoURL = await getDownloadURL(uploadTask.ref);
      }
      
      const updateData: Partial<ProfileFormValues & { photoURL?: string }> = {
          name: data.name,
          bio: data.bio,
          college: data.college,
          studyField: data.studyField,
          course: data.course,
      };

      if(photoURL) {
        updateData.photoURL = photoURL;
      } else {
        updateData.photoURL = '';
      }


      await updateDoc(userDocRef, updateData);

      toast({
        title: 'Profile Created!',
        description: 'Welcome to students notes!',
      });
      router.push('/dashboard');
    } catch (error) {
      console.error("Failed to update profile", error);
      toast({
        title: 'Update Failed',
        description: 'Could not save your profile. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isUserLoading || !user) {
    return (
        <div className="flex min-h-screen items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
       <div className="w-full max-w-2xl">
         <div className="mb-8 text-center">
          <div className="flex justify-center mb-4">
            <Logo />
          </div>
          <h1 className="text-3xl font-bold font-headline">Welcome!</h1>
          <p className="text-muted-foreground">Let's set up your profile.</p>
        </div>
        <Card>
            <CardHeader>
            <CardTitle>Tell us about yourself</CardTitle>
            <CardDescription>This information will be visible on your public profile.</CardDescription>
            </CardHeader>
            <CardContent>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <FormField
                    control={form.control}
                    name="photo"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Profile Photo</FormLabel>
                        <div className="flex items-center gap-4">
                            <Avatar className="h-24 w-24">
                                <AvatarImage src={photoPreview || undefined} alt={user.name || ''} />
                                <AvatarFallback className="text-3xl">{user.name?.charAt(0) || 'U'}</AvatarFallback>
                            </Avatar>
                            <FormControl>
                                <Input type="file" accept="image/png, image/jpeg" {...photoRef} onChange={(e) => {
                                    field.onChange(e.target.files);
                                    handlePhotoChange(e);
                                }}/>
                            </FormControl>
                        </div>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                        <Input placeholder="Your name" {...field} />
                        </FormControl>
                        <FormDescription>This is your public display name.</FormDescription>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Bio</FormLabel>
                        <FormControl>
                        <Textarea
                            placeholder="Tell us a little bit about yourself"
                            className="resize-none"
                            {...field}
                        />
                        </FormControl>
                        <FormDescription>A short bio to appear on your profile.</FormDescription>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <div className="grid md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="college"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>College/University</FormLabel>
                            <FormControl>
                            <Input placeholder="e.g. University of Example" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="studyField"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Field of Study</FormLabel>
                            <FormControl>
                            <Input placeholder="e.g. Computer Science" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                </div>
                <FormField
                        control={form.control}
                        name="course"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Course/Program</FormLabel>
                            <FormControl>
                            <Input placeholder="e.g. B.Sc. in Software Engineering" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                    Save and Continue
                </Button>
                </form>
            </Form>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
