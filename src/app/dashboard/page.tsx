'use client';

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Upload, Loader2 } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { NoteCard } from "@/components/note-card";
import Link from "next/link";
import { useCollection, useFirestore } from "@/firebase";
import { collection } from "firebase/firestore";
import type { Note } from "@/lib/placeholder-data";
import { useMemoFirebase } from "@/firebase/provider";

export default function DashboardPage() {
  const firestore = useFirestore();

  const notesCollectionRef = useMemoFirebase(
    () => (firestore ? collection(firestore, "notes") : null),
    [firestore]
  );
  
  const { data: notes, isLoading: isLoadingNotes } = useCollection<Note>(notesCollectionRef);

  const trendingNotes = notes ? [...notes].sort((a, b) => b.downloadCount - a.downloadCount).slice(0, 4) : [];
  const recentNotes = notes ? [...notes].sort((a, b) => {
    // Handle both Date objects and Firestore Timestamps
    const dateA = a.uploadDate.seconds ? a.uploadDate.toDate() : new Date(a.uploadDate);
    const dateB = b.uploadDate.seconds ? b.uploadDate.toDate() : new Date(b.uploadDate);
    return dateB.getTime() - dateA.getTime();
  }).slice(0, 4) : [];

  // Simple recommendation logic: reverse of recent for now
  const recommendedNotes = notes ? [...notes].sort((a, b) => a.downloadCount - b.downloadCount).slice(0, 4) : [];


  return (
    <DashboardLayout>
      <div className="relative">
        <div className="text-center mb-8">
            <h1 className="text-4xl font-bold font-headline tracking-tight">
                Find Your Next Study Material
            </h1>
            <p className="text-muted-foreground mt-2">
                Search from thousands of notes shared by students like you.
            </p>
        </div>
        
        <div className="relative mx-auto max-w-2xl mb-12">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
                type="search"
                placeholder="Search notes by subject, title, or topic..."
                className="w-full rounded-full pl-10 h-12 text-lg shadow-sm"
            />
            <Button type="submit" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full h-9 w-24 bg-primary hover:bg-primary/90">
                Search
            </Button>
        </div>

        {isLoadingNotes ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <>
            <section>
              <h2 className="text-2xl font-bold font-headline mb-4">Trending Notes</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {trendingNotes.map((note) => (
                  <NoteCard key={note.id} note={note} />
                ))}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="text-2xl font-bold font-headline mb-4">Recently Uploaded</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {recentNotes.map((note) => (
                  <NoteCard key={note.id} note={note} />
                ))}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="text-2xl font-bold font-headline mb-4">Recommended for You</h2>
               <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {recommendedNotes.map((note) => (
                  <NoteCard key={note.id} note={note} />
                ))}
              </div>
            </section>
          </>
        )}

        <Button asChild className="fixed bottom-8 right-8 h-16 w-16 rounded-full shadow-2xl bg-accent hover:bg-accent/90">
          <Link href="/upload">
            <Upload className="h-6 w-6" />
            <span className="sr-only">Upload Note</span>
          </Link>
        </Button>
      </div>
    </DashboardLayout>
  );
}
