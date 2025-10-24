'use client';

import DashboardLayout from "@/components/layout/dashboard-layout";
import { NoteCard } from "@/components/note-card";
import { FavoriteNote } from "@/lib/placeholder-data";
import { Bookmark, Loader2 } from "lucide-react";
import { useAuthUser, useFirestore } from "@/firebase";
import { useCollection } from "@/firebase/firestore/use-collection";
import { collection, query } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import React from "react";

export default function SavedNotesPage() {
  const { user } = useAuthUser();
  const firestore = useFirestore();

  const savedNotesQuery = useMemoFirebase(
      () =>
        firestore && user
          ? query(
              collection(firestore, "users", user.uid, "favoriteNotes"),
            )
          : null,
      [firestore, user]
    )

  const { data: savedNotes, isLoading } = useCollection<FavoriteNote>(savedNotesQuery);

  return (
    <DashboardLayout>
      <div className="flex items-center mb-6">
        <Bookmark className="h-6 w-6 mr-3 text-primary" />
        <h1 className="text-3xl font-bold font-headline">My Saved Notes</h1>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : savedNotes && savedNotes.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {savedNotes.map((note) => (
            <NoteCard key={note.id} note={note} isSavedNote={true} />
          ))}
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm mt-8 py-24">
          <div className="flex flex-col items-center gap-2 text-center">
            <Bookmark className="h-12 w-12 text-muted-foreground" />
            <h3 className="text-2xl font-bold tracking-tight">
              You have no saved notes
            </h3>
            <p className="text-sm text-muted-foreground">
              Click the bookmark icon on a note to save it for later.
            </p>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
