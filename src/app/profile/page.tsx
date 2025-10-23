'use client';

import DashboardLayout from '@/components/layout/dashboard-layout';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { mockNotes } from '@/lib/placeholder-data';
import {
  Upload,
  Bookmark,
  Calendar,
  Edit,
  LogOut,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { useUser } from '@/firebase/auth/use-user';
import { useAuth } from '@/firebase';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
  const { user: userProfile, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();

  // For now, we continue using mockNotes for the list of uploads
  const userUploads = mockNotes
    .filter(
      (note) => note.uploader.name === 'Alex Doe' || note.uploader.name === 'Jane Smith'
    )
    .slice(0, 3);
  
  const handleLogout = async () => {
    await auth.signOut();
    router.push('/');
  };

  if (isUserLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-full">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }
  
  if (!userProfile) {
     return (
      <DashboardLayout>
        <div className="text-center">
          <p>You must be logged in to view this page.</p>
          <Button asChild className="mt-4">
            <Link href="/login">Go to Login</Link>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="w-full">
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <Avatar className="h-24 w-24 border-4 border-primary">
                <AvatarImage src={userProfile.photoURL || undefined} alt={userProfile.name} />
                <AvatarFallback className="text-3xl">
                  {userProfile.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-center md:text-left">
                <h1 className="text-3xl font-bold font-headline">{userProfile.name}</h1>
                <p className="text-muted-foreground">{userProfile.college}</p>
                <div className="flex items-center justify-center md:justify-start gap-2 mt-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>
                    Joined on {new Date(userProfile.joinedDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline">
                  <Edit className="mr-2 h-4 w-4" /> Edit Profile
                </Button>
                <Button variant="destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" /> Logout
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Notes Uploaded</CardTitle>
              <Upload className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">12</div>
              <p className="text-xs text-muted-foreground">+2 this month</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Saved Notes</CardTitle>
              <Bookmark className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">28</div>
              <p className="text-xs text-muted-foreground">You have 5 unread notes</p>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-2xl font-bold font-headline mb-4">
            My Uploaded Notes
          </h2>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {userUploads.map((note) => (
                  <div
                    key={note.id}
                    className="flex items-center justify-between p-4 hover:bg-muted/50"
                  >
                    <div>
                      <Link
                        href={`/notes/${note.id}`}
                        className="font-semibold hover:underline"
                      >
                        {note.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {note.subject} - Uploaded on {note.uploadDate}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/notes/${note.id}`}>View</Link>
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
