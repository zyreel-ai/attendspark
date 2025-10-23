import DashboardLayout from "@/components/layout/dashboard-layout";
import { NoteCard } from "@/components/note-card";
import { mockNotes } from "@/lib/placeholder-data";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Bookmark } from "lucide-react";

export default function SavedNotesPage() {
  // For demonstration, we'll show a subset of mock notes as "saved".
  const savedNotes = mockNotes.slice(0, 5);

  return (
    <DashboardLayout>
      <div className="flex items-center mb-4">
        <h1 className="text-lg font-semibold md:text-2xl font-headline">My Saved Notes</h1>
      </div>
      {savedNotes.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {savedNotes.map((note) => (
            <NoteCard key={note.id} note={note} />
          ))}
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm">
          <div className="flex flex-col items-center gap-1 text-center">
            <Bookmark className="h-12 w-12 text-muted-foreground" />
            <h3 className="text-2xl font-bold tracking-tight">
              You have no saved notes
            </h3>
            <p className="text-sm text-muted-foreground">
              Start saving notes to see them here.
            </p>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

    