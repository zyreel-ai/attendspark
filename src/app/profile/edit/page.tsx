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
import DashboardLayout from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useUser } from '@/firebase/auth/use-user';
import { Loader2, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFirestore, useAuth } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { deleteUserAccount } from '@/ai/flows/delete-user-account';

const profileFormSchema = z.object({
  name: z.string().min(2, {
    message: 'Name must be at least 2 characters.',
  }),
  bio: z.string().max(160, { message: 'Bio must not be longer than 160 characters.' }).optional(),
  college: z.string().optional(),
  studyField: z.string().optional(),
  course: z.string().optional(),
  photo: z.any().optional(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function EditProfilePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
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
      toast({ title: "Error", description: "User not found.", variant: "destructive" });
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
        await uploadBytes(storageRef, photoFile);
        photoURL = await getDownloadURL(storageRef);
      }
      
      const updateData = {
          name: data.name,
          bio: data.bio,
          college: data.college,
          studyField: data.studyField,
          course: data.course,
          photoURL: photoURL || '',
      }

      await updateDoc(userDocRef, updateData);

      toast({
        title: 'Profile Updated',
        description: 'Your profile has been successfully updated.',
      });
      router.push('/profile');
    } catch (error) {
      console.error("Failed to update profile", error);
      toast({
        title: 'Update Failed',
        description: 'Could not update your profile. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const handleDeleteAccount = async () => {
    if (!user) return;
    
    const confirmed = window.confirm("Are you absolutely sure you want to delete your account? This will permanently delete all your data, including your notes and comments. This action cannot be undone.");
    if (!confirmed) return;

    setIsDeleting(true);
    toast({ title: 'Deleting Account...', description: 'Please wait while we remove all your data.'});

    try {
      await deleteUserAccount({ userId: user.id });
      await auth?.signOut();
      toast({ title: 'Account Deleted', description: 'Your account has been permanently deleted.' });
      router.push('/');
    } catch (error: any) {
      console.error("Error deleting account:", error);
      toast({
        title: 'Deletion Failed',
        description: `Could not delete your account: ${error.message}. You may need to sign out and sign back in to complete this action.`,
        variant: 'destructive',
      });
      setIsDeleting(false);
    }
  };


  if (isUserLoading || !user) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-full">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout showBackButton>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Edit Profile</CardTitle>
            <CardDescription>Make changes to your public profile.</CardDescription>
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
                              <AvatarImage src={photoPreview || undefined} alt={user.name} />
                              <AvatarFallback className="text-3xl">{user.name.charAt(0)}</AvatarFallback>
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
                  Update Profile
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
        
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Deleting your account is permanent. All your data, including uploaded notes and comments, will be removed. This action cannot be undone.
            </p>
            <Button variant="destructive" className="w-full" onClick={handleDeleteAccount} disabled={isDeleting}>
              {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              Delete My Account
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
