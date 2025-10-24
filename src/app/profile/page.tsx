'use client';

import DashboardLayout from '@/components/layout/dashboard-layout';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useFirestore, useUser } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemoFirebase } from '@/firebase/provider';
import type { Note, FavoriteNote } from '@/lib/placeholder-data';
import {
  Plus,
  Bookmark,
  Calendar,
  Edit,
  Loader2,
  GraduationCap,
  BookCopy,
  Lightbulb,
  Trash2,
  Send,
  FileText,
  FileUp,
} from 'lucide-react';
import Link from 'next/link';
import { collection, query, where, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function ProfilePage() {
  const { user: userProfile, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userNotesQuery = useMemoFirebase(
    () =>
      firestore && userProfile
        ? query(
            collection(firestore, 'notes'),
            where('uploaderId', '==', userProfile.id)
          )
        : null,
    [firestore, userProfile]
  );
  
  const savedNotesQuery = useMemoFirebase(
    () =>
      firestore && userProfile
        ? collection(firestore, 'users', userProfile.id, 'favoriteNotes')
        : null,
    [firestore, userProfile]
  );

  const { data: userUploads, isLoading: isLoadingUploads, setData: setUserUploads } = useCollection<Note>(userNotesQuery);

  const { data: savedNotes, isLoading: isLoadingSaved } = useCollection<FavoriteNote>(savedNotesQuery);

  const publishedNotes = useMemoFirebase(() => userUploads?.filter(note => note.status === 'published') || [], [userUploads]);
  const draftNotes = useMemoFirebase(() => userUploads?.filter(note => note.status === 'draft') || [], [userUploads]);


  const handleDeleteNote = async (noteId: string) => {
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'notes', noteId));
      setUserUploads(prev => prev?.filter(note => note.id !== noteId) || null);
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

  const handlePublishNote = async (noteId: string) => {
      if (!firestore) return;
      try {
          const noteRef = doc(firestore, 'notes', noteId);
          await updateDoc(noteRef, { status: 'published' });
           setUserUploads(prev => prev?.map(note => note.id === noteId ? {...note, status: 'published'} : note) || null);
          toast({
              title: 'Note Published!',
              description: 'Your note is now visible to everyone.'
          })
      } catch (error) {
          console.error("Error publishing note:", error);
          toast({ title: 'Error', description: 'Could not publish note.', variant: 'destructive'})
      }
  }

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
          <p>Could not load user profile. You may need to log in again.</p>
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
                  {userProfile.name.charAt(0).toUpperCase()}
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
                Published Notes
              </CardTitle>
              <FileUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{publishedNotes?.length || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Saved Notes</CardTitle>
              <Bookmark className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{savedNotes?.length || 0}</div>
            </CardContent>
          </Card>
           <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Drafts</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{draftNotes?.length || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* My Uploaded Notes Section */}
        <div>
          <h2 className="text-2xl font-bold font-headline mb-4">
            My Notes
          </h2>
          <Tabs defaultValue="published">
              <TabsList>
                  <TabsTrigger value="published">Published ({publishedNotes?.length || 0})</TabsTrigger>
                  <TabsTrigger value="drafts">Drafts ({draftNotes?.length || 0})</TabsTrigger>
              </TabsList>
              <TabsContent value="published">
                <Card>
                    <CardContent className="p-0">
                    {publishedNotes && publishedNotes.length > 0 ? (
                        <div className="divide-y">
                        {publishedNotes.map((note) => (
                            <div
                            key={note.id}
                            className="flex items-center justify-between p-4 hover:bg-muted/50"
                            >
                            <Link
                                href={`/notes/${note.id}`}
                                className="font-semibold hover:underline truncate flex-1"
                            >
                                {note.title}
                            </Link>
                            <div className="flex items-center gap-2 ml-4">
                                <Button variant="ghost" size="icon" asChild>
                                    <Link href={`/notes/${note.id}`}><Edit className="h-4 w-4" /></Link>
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
                        You haven't published any notes yet.
                        <Button asChild className="mt-4 block mx-auto">
                            <Link href="/upload">Upload a note</Link>
                        </Button>
                        </div>
                    )}
                    </CardContent>
                </Card>
              </TabsContent>
               <TabsContent value="drafts">
                 <Card>
                    <CardContent className="p-0">
                    {draftNotes && draftNotes.length > 0 ? (
                        <div className="divide-y">
                        {draftNotes.map((note) => (
                            <div
                            key={note.id}
                            className="flex items-center justify-between p-4 hover:bg-muted/50"
                            >
                            <Link
                                href={`/notes/${note.id}`}
                                className="font-semibold hover:underline truncate flex-1"
                            >
                                {note.title}
                            </Link>
                            <div className="flex items-center gap-2 ml-4">
                                <Button variant="outline" size="sm" onClick={() => handlePublishNote(note.id)}>
                                    <Send className="h-4 w-4 mr-2"/> Publish
                                </Button>
                                <Button variant="ghost" size="icon" asChild>
                                    <Link href={`/notes/${note.id}`}><Edit className="h-4 w-4" /></Link>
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
                        You have no drafts.
                         <Button asChild className="mt-4 block mx-auto">
                            <Link href="/upload">Upload a note</Link>
                        </Button>
                        </div>
                    )}
                    </CardContent>
                </Card>
              </TabsContent>
          </Tabs>
        </div>
      </div>
    </DashboardLayout>
  );
}
