'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { useUser } from '@/firebase/auth/use-user';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { studentKoppulaAnjanData } from '@/lib/profile-data';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { deleteUserAccount } from '@/ai/flows/delete-user-account';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/firebase';
import { useRouter } from 'next/navigation';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
  } from "@/components/ui/alert-dialog"

export default function StudentProfilePage() {
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const auth = useAuth();
  const router = useRouter();


  if (isUserLoading || !user) {
    return <ProfileSkeleton />;
  }

  const userInitials = user.name
    ?.split(' ')
    .map((n) => n[0])
    .join('');

  const studentData = {
    ...user,
    ...studentKoppulaAnjanData.personal,
  };


  const handleDeleteAccount = async () => {
    if (!user) return;
    try {
        // This is a server-side action that needs admin privileges.
        // In a real app, this would be a request to a backend service.
        const result = await deleteUserAccount({ userId: user.id });

        if (result.success) {
            toast({
                title: 'Account Deletion Successful',
                description: 'Your account has been permanently deleted.',
            });
            // The auth user is deleted on the backend, but we also need to sign out the client
            await auth.signOut();
            router.push('/');
        } else {
            throw new Error(result.message);
        }

    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Account Deletion Failed',
            description: error.message || 'An unexpected error occurred.',
        });
    }
  }

  return (
    <DashboardLayout allowedRoles={['student']}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>My Profile</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
            <Avatar className="h-24 w-24">
              <AvatarImage
                src={studentData.profilePictureUrl}
                alt={user.name}
              />
              <AvatarFallback>{userInitials}</AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <h2 className="text-2xl font-bold">{user.name}</h2>
              <p className="text-muted-foreground">{user.email}</p>
              <p className="text-sm text-muted-foreground">
                Roll No: {studentData.rollNumber} | Year: {studentData.year} |
                Section: {studentData.section}
              </p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Account Settings</CardTitle>
            </CardHeader>
            <CardContent>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive">Delete Account</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete your
                            account and remove your data from our servers.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteAccount}>Continue</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
                <p className="text-sm text-muted-foreground mt-2">Permanently delete your account and all associated data.</p>
            </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

function ProfileSkeleton() {
  return (
    <DashboardLayout allowedRoles={['student']}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-1/4" />
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
            <Skeleton className="h-24 w-24 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-4 w-56" />
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
