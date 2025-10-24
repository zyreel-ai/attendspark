'use client';

import DashboardLayout from '@/components/layout/dashboard-layout';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth, useAuthUser, useFirestore, useUser } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemoFirebase } from '@/firebase/provider';
import type { Note } from '@/lib/placeholder-data';
import {
  Plus,
  Bookmark,
  Calendar,
  Edit,
  LogOut,
  Loader2,
  GraduationCap,
  BookCopy,
  Lightbulb,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc, deleteDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

export default function ProfilePage() {
  const { user: userProfile, isUserLoading } = useUser();
  const { user: authUser } = useAuthUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const userNotesQuery = useMemoFirebase(
    () =>
      firestore && authUser
        ? query(
            collection(firestore, 'notes'),
            where('uploaderId', '==', authUser.uid)
          )
        : null,
    [firestore, authUser]
  );
  
  const savedNotesQuery = useMemoFirebase(
    () =>
      firestore && authUser
        ? collection(firestore, 'users', authUser.uid, 'favoriteNotes')
        : null,
    [firestore, authUser]
  );

  const { data: userUploads, isLoading: isLoadingUploads } =
    useCollection<Note>(userNotesQuery);

  const { data: savedNotes, isLoading: isLoadingSaved } = useCollection<any>(savedNotesQuery);

  const handleLogout = async () => {
    if (auth) {
      await auth.signOut();
      router.push('/');
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'notes', noteId));
      toast({
        title: 'Note Deleted',
        description: 'The note has been successfully removed.',
      });
    } catch (error) {
      console.error('Error deleting note:', error);
      toast({
        title: 'Error',
        description: 'Could not delete the note. Please try again.',
        variant: 'destructive',
      });
    }
  };

  if (isUserLoading || isLoadingUploads || isLoadingSaved) {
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
  
  const joinedDate = userProfile.joinedDate?.toDate ? userProfile.joinedDate.toDate() : (userProfile.joinedDate ? new Date(userProfile.joinedDate) : new Date());

  return (
    <DashboardLayout>
      <div className="w-full">
        {/* Profile Header Card */}
        <Card className="mb-8 overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-primary to-accent" />
          <CardContent className="p-6 pt-0">
            <div className="flex flex-col md:flex-row items-center gap-6 -mt-16">
              <Avatar className="h-32 w-32 border-4 border-background bg-background shadow-lg">
                <AvatarImage
                  src={userProfile.photoURL || undefined}
                  alt={userProfile.name}
                />
                <AvatarFallback className="text-4xl">
                  {userProfile.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-center md:text-left mt-4 md:mt-16">
                <h1 className="text-3xl font-bold font-headline">
                  {userProfile.name}
                </h1>
                <p className="text-muted-foreground">{userProfile.email}</p>
              </div>
              <div className="flex gap-2 self-center md:self-start md:mt-6">
                <Button variant="outline" asChild>
                  <Link href="/profile/edit">
                    <Edit className="mr-2 h-4 w-4" /> Edit Profile
                  </Link>
                </Button>
                <Button variant="destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" /> Logout
                </Button>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5"/>
                    <span>{userProfile.college || 'Not Specified'}</span>
                </div>
                 <div className="flex items-center gap-2">
                    <BookCopy className="h-5 w-5"/>
                    <span>{userProfile.studyField || 'Not Specified'}</span>
                </div>
                 <div className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5"/>
                    <span>{userProfile.course || 'Not Specified'}</span>
                </div>
            </div>
            {userProfile.bio && (
                 <div className="mt-4 pt-4 border-t">
                    <h3 className="font-semibold mb-1">Bio</h3>
                    <p className="text-sm text-muted-foreground">{userProfile.bio}</p>
                </div>
            )}
          </CardContent>
        </Card>

        {/* Stats Section */}
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Notes Uploaded
              </CardTitle>
              <Plus className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{userUploads?.length || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Saved Notes</CardTitle>
              <Bookmark className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{savedNotes?.length || 0}</div>
               <p className="text-xs text-muted-foreground">Saved in your library</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Joined Date</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {joinedDate.toLocaleDateString()}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* My Uploaded Notes Section */}
        <div>
          <h2 className="text-2xl font-bold font-headline mb-4">
            My Uploaded Notes
          </h2>
          <Card>
            <CardContent className="p-0">
              {userUploads && userUploads.length > 0 ? (
                <div className="divide-y">
                  {userUploads.map((note) => (
                    <div
                      key={note.id}
                      className="flex items-center justify-between p-4 hover:bg-muted/50"
                    >
                      <div className="flex-1 overflow-hidden">
                        <Link
                          href={`/notes/${note.id}`}
                          className="font-semibold hover:underline truncate"
                        >
                          {note.title}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {note.subjectName} - Uploaded on{' '}
                          {new Date(note.uploadDate?.toDate ? note.uploadDate.toDate() : note.uploadDate).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/notes/${note.id}`}>View</Link>
                        </Button>
                         <Button variant="destructive" size="icon" onClick={() => handleDeleteNote(note.id)}>
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Delete note</span>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground">
                  You haven&apos;t uploaded any notes yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
