'"use client";

import { useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { NoteCard } from "@/components/note-card";
import { mockNotes } from "@/lib/placeholder-data";
import { Input } from "@/components/ui/input";
import { Search as SearchIcon } from "lucide-react";
import React from "react";

export default function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';

  const filteredNotes = React.useMemo(() => {
    if (!query) {
      return mockNotes; 
    }
    return mockNotes.filter(
      (note) =>
        note.title.toLowerCase().includes(query.toLowerCase()) ||
        note.subject.toLowerCase().includes(query.toLowerCase()) ||
        note.description.toLowerCase().includes(query.toLowerCase())
    );
  }, [query]);

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-4">
        <div className="relative">
          <h1 className="text-lg font-semibold md:text-2xl font-headline mb-4">Search Results</h1>
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search notes..."
              className="w-full rounded-lg pl-10 h-11 shadow-sm"
              defaultValue={query}
            />
          </div>
        </div>
        
        {filteredNotes.length > 0 ? (
            <div>
                <p className="text-muted-foreground mb-4">Found {filteredNotes.length} result(s) for &quot;{query}&quot;</p>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredNotes.map((note) => (
                        <NoteCard key={note.id} note={note} />
                    ))}
                </div>
            </div>
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm mt-8 py-24">
            <div className="flex flex-col items-center gap-1 text-center">
              <SearchIcon className="h-12 w-12 text-muted-foreground" />
              <h3 className="text-2xl font-bold tracking-tight">
                No results found
              </h3>
              <p className="text-sm text-muted-foreground">
                Try adjusting your search terms.
              </p>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

    