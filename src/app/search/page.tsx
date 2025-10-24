'"use client";

import { useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { NoteCard } from "@/components/note-card";
import { mockNotes } from "@/lib/placeholder-data";
import { Input } from "@/components/ui/input";
import { Search as SearchIcon } from "lucide-react";
import React from "react";
import { useCollection, useFirestore } from "@/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import type { Note } from "@/lib/placeholder-data";
import { useMemoFirebase } from "@/firebase/provider";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export default function SearchPage() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [searchTerm, setSearchTerm] = React.useState(initialQuery);
  const [notes, setNotes] = React.useState<Note[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const firestore = useFirestore();

  const handleSearch = React.useCallback(async (term: string) => {
    if (!firestore || !term) {
      setNotes([]);
      return;
    }
    setIsLoading(true);
    try {
      const notesRef = collection(firestore, 'notes');
      
      // A simple search. For production, a more advanced solution like Algolia or Meilisearch is recommended.
      // This query is case-sensitive and only matches prefixes.
      const titleQuery = query(notesRef, where('title', '>=', term), where('title', '<=', term + '\uf8ff'));
      const subjectQuery = query(notesRef, where('subjectName', '>=', term), where('subjectName', '<=', term + '\uf8ff'));

      const [titleSnapshot, subjectSnapshot] = await Promise.all([
        getDocs(titleQuery),
        getDocs(subjectQuery)
      ]);

      const resultsMap = new Map<string, Note>();
      
      titleSnapshot.forEach(doc => {
        resultsMap.set(doc.id, { id: doc.id, ...doc.data() } as Note);
      });

      subjectSnapshot.forEach(doc => {
        resultsMap.set(doc.id, { id: doc.id, ...doc.data() } as Note);
      });
      
      const combinedResults = Array.from(resultsMap.values());
      // For this simple implementation, we'll do a client-side filter for description
      const allNotesSnapshot = await getDocs(collection(firestore, 'notes'));
      allNotesSnapshot.forEach(doc => {
          const noteData = { id: doc.id, ...doc.data() } as Note;
          if(noteData.description.toLowerCase().includes(term.toLowerCase()) && !resultsMap.has(doc.id)) {
              resultsMap.set(doc.id, noteData);
          }
      });


      setNotes(Array.from(resultsMap.values()));

    } catch (error) {
      console.error("Error searching notes: ", error);
      // Handle error, e.g., show a toast notification
    } finally {
      setIsLoading(false);
    }
  }, [firestore]);


  React.useEffect(() => {
    if (initialQuery) {
      handleSearch(initialQuery);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery, firestore]);

  const onSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      handleSearch(searchTerm);
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-4">
        <div className="relative">
          <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Search Notes</h1>
          <form onSubmit={onSearchSubmit} className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search notes by subject, title, or topic..."
              className="w-full rounded-lg pl-10 h-11 shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md h-9">
              Search
            </Button>
          </form>
        </div>
        
        {isLoading ? (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        ) : searchTerm && notes.length > 0 ? (
            <div>
                <p className="text-muted-foreground mb-4">Found {notes.length} result(s) for &quot;{searchTerm}&quot;</p>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {notes.map((note) => (
                        <NoteCard key={note.id} note={note} />
                    ))}
                </div>
            </div>
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm mt-8 py-24">
            <div className="flex flex-col items-center gap-1 text-center">
              <SearchIcon className="h-12 w-12 text-muted-foreground" />
              <h3 className="text-2xl font-bold tracking-tight">
                {searchTerm ? "No results found" : "Search for notes"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {searchTerm ? "Try adjusting your search terms." : "Enter a query to find notes."}
              </p>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
