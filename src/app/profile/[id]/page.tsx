'use client';

import DashboardLayout from '@/components/layout/dashboard-layout';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useFirestore, useDoc, useUser } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useMemoFirebase } from '@/firebase/provider';
import type { Note, UserProfile } from '@/lib/placeholder-data';
import {
  Loader2,
  GraduationCap,
  BookCopy,
  Lightbulb,
  FileUp,
} from 'lucide-react';
import Link from 'next/link';
import { collection, query, where, doc } from 'firebase/firestore';
import { useMemo } from 'react';
import { NoteCard } from '@/components/note-card';
import { useParams, notFound, useRouter } from 'next/navigation';


export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { id: userId } = params;
  
  const { user: currentUser } = useUser();
  const firestore = useFirestore();
  
  const isOwnProfile = currentUser?.id === userId;

  // Redirect to the main profile page if the user is viewing their own page via a dynamic route
  if (isOwnProfile) {
    router.replace('/profile');
    return null; // Return null to prevent rendering anything while redirecting
  }

  const userProfileRef = useMemoFirebase(
      () => firestore && userId ? doc(firestore, 'users', userId as string) : null,
      [firestore, userId]
  )

  const userNotesQuery = useMemoFirebase(
    () =>
      firestore && userId
        ? query(
            collection(firestore, 'notes'),
            where('uploaderId', '==', userId as string),
            where('status', '==', 'published')
          )
        : null,
    [firestore, userId]
  );
  
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);
  const { data: userUploads, isLoading: isLoadingUploads } = useCollection<Note>(userNotesQuery);


  if (isProfileLoading || isLoadingUploads) {
    return (
      <DashboardLayout showBackButton>
        <div className="flex justify-center items-center h-full">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!userProfile) {
    notFound();
  }

  return (
    <DashboardLayout showBackButton>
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
              <div className="text-2xl font-bold">{userUploads?.length || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* User's Published Notes Section */}
        <div>
          <h2 className="text-2xl font-bold font-headline mb-4">
            {userProfile.name}'s Notes
          </h2>
          {userUploads && userUploads.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {userUploads.map((note) => (
                    <NoteCard key={note.id} note={note} />
                ))}
            </div>
            ) : (
            <div className="text-center py-12 rounded-lg border border-dashed">
                <p className="text-muted-foreground">{userProfile.name} hasn't published any notes yet.</p>
            </div>
        )}
        </div>
      </div>
    </DashboardLayout>
  );
}
