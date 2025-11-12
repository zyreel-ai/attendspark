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
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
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

  if (isUserLoading || !user) {
    return <ProfileSkeleton />;
  }

  const userInitials = user.name
    ?.split(' ')
    .map((n) => n[0])
    .join('');

  const handleDeleteAccount = async () => {
    // In a real application, this would trigger a secure backend function (e.g., a Cloud Function)
    // to delete the user's Auth record, Firestore document, and any associated data in Storage.
    // For this prototype, we'll simulate the action and show a toast.
    toast({
        variant: 'destructive',
        title: 'Feature Not Implemented',
        description: 'Secure account deletion must be handled on the backend. Simulating success.',
    });
  }

  return (
    <DashboardLayout title="My Profile" allowedRoles={['student']} showBackButton>
      <div className="space-y-6">
        <Card>
          <CardHeader className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left md:pt-6 pt-6">
            <Avatar className="h-24 w-24">
              <AvatarImage
                src={user.profilePictureUrl}
                alt={user.name}
              />
              <AvatarFallback>{userInitials}</AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <h2 className="text-2xl font-bold">{user.name}</h2>
              <p className="text-muted-foreground">{user.email}</p>
              <p className="text-sm text-muted-foreground">
                {user.enrollment && `Roll No: ${user.enrollment}`}
                {user.year && ` | Year: ${user.year}`}
                {user.department && ` | Dept: ${user.department}`}
              </p>
            </div>
          </CardHeader>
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
                            account and remove all your data from our servers.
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
    <DashboardLayout title="My Profile" allowedRoles={['student']} showBackButton>
      <div className="space-y-6">
        <Card>
          <CardHeader className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left md:pt-6 pt-6">
            <Skeleton className="h-24 w-24 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-4 w-56" />
            </div>
          </CardHeader>
        </Card>
         <Card>
            <CardHeader>
                <Skeleton className="h-7 w-1/3" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-10 w-36" />
                <Skeleton className="h-4 w-3/4 mt-2" />
            </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
