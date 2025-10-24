import Link from "next/link";
import type { Note, FavoriteNote } from "@/lib/placeholder-data";
import {
  Card,
  CardContent,
  CardFooter,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Calendar, User, Bookmark, Eye } from "lucide-react";
import { useAuthUser, useFirestore } from "@/firebase";
import { doc, deleteDoc, addDoc, collection, serverTimestamp, getDoc, runTransaction, query, where, getDocs } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

type NoteCardProps = {
  note: Partial<Note & FavoriteNote>;
  className?: string;
  isSavedNote?: boolean;
};

export function NoteCard({ note: initialNote, className, isSavedNote = false }: NoteCardProps) {
  const { user } = useAuthUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  // Use a more descriptive name for the combined note state
  const [displayNote, setDisplayNote] = useState<Partial<Note & FavoriteNote>>(initialNote);
  
  const noteIdToUse = isSavedNote ? (initialNote as FavoriteNote).noteId : initialNote.id;
  
  const [isSaved, setIsSaved] = useState(isSavedNote);
  const [favoriteId, setFavoriteId] = useState<string | null>(isSavedNote ? initialNote.id : null);


  useEffect(() => {
    const fetchFullNoteDetails = async () => {
        if (!firestore || !noteIdToUse) return;

        // If it's a favorite note, it might be missing details. Fetch the full note.
        if (isSavedNote && !('downloadCount' in initialNote)) {
            const noteRef = doc(firestore, 'notes', noteIdToUse);
            const noteSnap = await getDoc(noteRef);
            if (noteSnap.exists()) {
                // Combine favorite info with full note info
                setDisplayNote({ ...initialNote, ...noteSnap.data(), id: noteSnap.id });
            } else {
                // The original note was deleted, this favorite is a broken link.
                // In a real app, you might want to auto-delete this favorite.
                // For now, we'll just show what we have.
                setDisplayNote(initialNote);
            }
        } else {
             setDisplayNote(initialNote);
        }

        // Separately, check if the current user has saved THIS note.
        // This is for non-favorite notes to show the correct bookmark status.
        if (user && !isSavedNote) {
            const favNotesCollection = collection(firestore, 'users', user.uid, 'favoriteNotes');
            const q = query(favNotesCollection, where('noteId', '==', noteIdToUse));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                setIsSaved(true);
                setFavoriteId(querySnapshot.docs[0].id);
            } else {
                setIsSaved(false);
                setFavoriteId(null);
            }
        }
    };
    fetchFullNoteDetails();
  }, [initialNote, firestore, user, noteIdToUse, isSavedNote]);
  

  const handleSaveToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!user || !firestore || !displayNote.id) {
        toast({ title: "Please login", description: "You need to be logged in to save notes.", variant: "destructive"});
        return;
    };

    if (isSaved && favoriteId) {
      // Unsave
       try {
        const favDocRef = doc(firestore, "users", user.uid, "favoriteNotes", favoriteId);
        await deleteDoc(favDocRef);
        setIsSaved(false);
        setFavoriteId(null);
        toast({ title: "Unsaved", description: "Note removed from your library." });
      } catch (error) {
        console.error("Error unsaving note:", error);
        toast({ title: "Error", description: "Could not remove note.", variant: "destructive" });
      }
    } else {
      // Save
      try {
        const favoriteNotesCollectionRef = collection(firestore, "users", user.uid, "favoriteNotes");
        const newFavDoc = await addDoc(favoriteNotesCollectionRef, {
          noteId: displayNote.id,
          title: displayNote.title,
          subjectName: displayNote.subjectName,
          thumbnailUrl: displayNote.thumbnailUrl,
          saveDate: serverTimestamp(),
        });
        setIsSaved(true);
        setFavoriteId(newFavDoc.id);
        toast({ title: "Saved!", description: "Note added to your library." });
      } catch (error) {
        console.error("Error saving note:", error);
        toast({ title: "Error", description: "Could not save note.", variant: "destructive" });
      }
    }
  };
  
  const uploadDate = 'uploadDate' in displayNote ? displayNote.uploadDate : null;
  const saveDate = 'saveDate' in displayNote ? displayNote.saveDate : null;
  const formattedDate = (date: any) => {
    if (!date) return 'N/A';
    const d = date.toDate ? date.toDate() : new Date(date);
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
  };


  return (
    <Card className={cn(`flex flex-col overflow-hidden transition-all hover:shadow-lg hover:scale-105 transform-gpu duration-300 ease-in-out animate-in fade-in-0 zoom-in-95`, className)}>
      <CardContent className="p-4 flex-grow">
        <CardTitle className="text-lg font-bold line-clamp-2 leading-tight mb-2 h-14">
          <Link href={`/notes/${noteIdToUse}`} className="hover:text-primary transition-colors">{displayNote.title}</Link>
        </CardTitle>
        {'description' in displayNote && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2 h-10">
                {displayNote.description}
            </p>
        )}
        
        {'uploaderName' in displayNote && (
            <div className="mt-3 text-sm text-muted-foreground flex items-center">
                <User className="h-4 w-4 mr-1.5" />
                <span>By: {displayNote.uploaderName}</span>
            </div>
        )}
         <div className="mt-1 flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>{isSavedNote ? `Saved ${formattedDate(saveDate)}` : `Uploaded ${formattedDate(uploadDate)}`}</span>
            </div>
            <div className="flex items-center gap-2">
                {'viewCount' in displayNote && typeof displayNote.viewCount === 'number' && (
                    <div className="flex items-center gap-1">
                        <Eye className="h-4 w-4" />
                        <span>{displayNote.viewCount}</span>
                    </div>
                )}
                {'downloadCount' in displayNote && typeof displayNote.downloadCount === 'number' && (
                    <div className="flex items-center gap-1">
                        <Download className="h-4 w-4" />
                        <span>{displayNote.downloadCount}</span>
                    </div>
                )}
            </div>
         </div>
      </CardContent>
      <CardFooter className="p-2 border-t bg-muted/50">
         <div className="flex w-full gap-2">
            <Button size="sm" variant="ghost" className="w-full" asChild>
                <Link href={`/notes/${noteIdToUse}`}>Preview</Link>
            </Button>
            <Button size="sm" variant={isSaved ? "secondary" : "ghost"} className="w-full" onClick={handleSaveToggle} disabled={!user || user.isAnonymous}>
                <Bookmark className={cn("mr-2 h-4 w-4", isSaved && "fill-current")}/> {isSaved ? 'Saved' : 'Save'}
            </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
