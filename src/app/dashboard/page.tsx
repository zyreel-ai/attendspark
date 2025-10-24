'use client';

import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { NoteCard } from "@/components/note-card";
import Link from "next/link";
import { useCollection, useFirestore } from "@/firebase";
import { collection, limit, query, orderBy, where } from "firebase/firestore";
import type { Note } from "@/lib/placeholder-data";
import { useMemoFirebase } from "@/firebase/provider";

export default function DashboardPage() {
  const firestore = useFirestore();

  const notesCollectionRef = useMemoFirebase(
    () => (firestore ? collection(firestore, "notes") : null),
    [firestore]
  );
  
  const publishedNotesQuery = useMemoFirebase(() => (notesCollectionRef ? query(notesCollectionRef, where('status', '==', 'published')) : null), [notesCollectionRef]);

  const trendingQuery = useMemoFirebase(() => (publishedNotesQuery ? query(publishedNotesQuery, orderBy('downloadCount', 'desc'), limit(4)) : null), [publishedNotesQuery]);
  const recentQuery = useMemoFirebase(() => (publishedNotesQuery ? query(publishedNotesQuery, orderBy('uploadDate', 'desc'), limit(4)) : null), [publishedNotesQuery]);
  const recommendedQuery = useMemoFirebase(() => (publishedNotesQuery ? query(publishedNotesQuery, orderBy('viewCount', 'desc'), limit(4)) : null), [publishedNotesQuery]);


  const { data: trendingNotes, isLoading: isLoadingTrending } = useCollection<Note>(trendingQuery);
  const { data: recentNotes, isLoading: isLoadingRecent } = useCollection<Note>(recentQuery);
  const { data: recommendedNotes, isLoading: isLoadingRecommended } = useCollection<Note>(recommendedQuery);

  const isLoading = !firestore || isLoadingTrending || isLoadingRecent || isLoadingRecommended;


  return (
    <DashboardLayout>
      <div className="relative">
        <div className="text-center mb-12">
            <h1 className="text-4xl font-bold font-headline tracking-tight">
                Find Your Next Study Material
            </h1>
            <p className="text-muted-foreground mt-2">
                Browse notes shared by students like you.
            </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <>
            <section>
              <h2 className="text-2xl font-bold font-headline mb-4">Trending Notes</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {trendingNotes?.map((note) => (
                  <NoteCard key={note.id} note={note} />
                ))}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="text-2xl font-bold font-headline mb-4">Recently Uploaded</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {recentNotes?.map((note) => (
                  <NoteCard key={note.id} note={note} />
                ))}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="text-2xl font-bold font-headline mb-4">Recommended for You</h2>
               <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {recommendedNotes?.map((note) => (
                  <NoteCard key={note.id} note={note} />
                ))}
              </div>
            </section>
          </>
        )}

        <Button asChild className="fixed bottom-24 md:bottom-8 right-8 h-16 w-16 rounded-full shadow-2xl bg-accent hover:bg-accent/90">
          <Link href="/upload">
            <Plus className="h-6 w-6" />
            <span className="sr-only">Upload Note</span>
          </Link>
        </Button>
      </div>
    </DashboardLayout>
  );
}
