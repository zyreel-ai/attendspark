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

// MOCK data, since this isn't on the user profile yet.
const MOCK_PROFILE_DETAILS = {
    rollNumber: "21A91A05J4",
    year: 3,
    section: "C",
};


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
    ...MOCK_PROFILE_DETAILS,
  };


  const handleDeleteAccount = async () => {
    toast({
        variant: 'destructive',
        title: 'Feature Not Implemented',
        description: 'Secure account deletion must be handled by a backend server.',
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
                Roll No: {studentData.rollNumber} | Year: {studentData.year} |
                Section: {studentData.section}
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
                            account and remove your data from our servers. This action requires backend implementation.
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
      </div>
    </DashboardLayout>
  );
}
