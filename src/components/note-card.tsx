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
};

export function NoteCard({ note: initialNote, className }: NoteCardProps) {
  const { user } = useAuthUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [note, setNote] = useState(initialNote);
  
  const isFavoriteNote = (n: typeof initialNote): n is FavoriteNote => 'noteId' in n;

  const noteId = isFavoriteNote(note) ? note.noteId : note.id;
  
  const [isSaved, setIsSaved] = useState(isFavoriteNote(note));
  const [favoriteId, setFavoriteId] = useState<string | null>(isFavoriteNote(note) ? note.id : null);


  // If this is a favorite note, we might need to fetch the full note details
  // Also check if the note is saved by the current user
  useEffect(() => {
    const processNote = async () => {
      if (!firestore) return;
      
      let finalNote = initialNote;
      if (isFavoriteNote(initialNote) && !('downloadCount' in initialNote)) {
        const noteRef = doc(firestore, 'notes', initialNote.noteId);
        const noteSnap = await getDoc(noteRef);
        if (noteSnap.exists()) {
          finalNote = { ...initialNote, ...noteSnap.data(), id: noteSnap.id } as Note;
        }
      }
      setNote(finalNote);

      if (user && !isFavoriteNote(initialNote)) {
          const favNotesCollection = collection(firestore, 'users', user.uid, 'favoriteNotes');
          const q = query(favNotesCollection, where('noteId', '==', initialNote.id));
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
    processNote();
  }, [initialNote, firestore, user]);
  

  const handleSaveToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!user || !firestore || !note.id) return;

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
          noteId: note.id,
          title: note.title,
          subjectName: note.subjectName,
          thumbnailUrl: note.thumbnailUrl,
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
  
  const uploadDate = 'uploadDate' in note ? note.uploadDate : null;
  const saveDate = 'saveDate' in note ? note.saveDate : null;
  const formattedDate = (date: any) => {
    if (!date) return 'N/A';
    const d = date.toDate ? date.toDate() : new Date(date);
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
  };


  return (
    <Card className={cn(`flex flex-col overflow-hidden transition-all hover:shadow-lg hover:scale-105 transform-gpu duration-300 ease-in-out animate-in fade-in-0 zoom-in-95`, className)}>
      <CardContent className="p-4 flex-grow">
        <CardTitle className="text-lg font-bold line-clamp-2 leading-tight mb-2 h-14">
          <Link href={`/notes/${noteId}`} className="hover:text-primary transition-colors">{note.title}</Link>
        </CardTitle>
        {'description' in note && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2 h-10">
                {note.description}
            </p>
        )}
        
        {'uploaderName' in note && (
            <div className="mt-3 text-sm text-muted-foreground flex items-center">
                <User className="h-4 w-4 mr-1.5" />
                <span>By: {note.uploaderName}</span>
            </div>
        )}
         <div className="mt-1 flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>{isFavoriteNote(note) ? `Saved ${formattedDate(saveDate)}` : formattedDate(uploadDate)}</span>
            </div>
            <div className="flex items-center gap-2">
                {'viewCount' in note && typeof note.viewCount === 'number' && (
                    <div className="flex items-center gap-1">
                        <Eye className="h-4 w-4" />
                        <span>{note.viewCount}</span>
                    </div>
                )}
                {'downloadCount' in note && typeof note.downloadCount === 'number' && (
                    <div className="flex items-center gap-1">
                        <Download className="h-4 w-4" />
                        <span>{note.downloadCount}</span>
                    </div>
                )}
            </div>
         </div>
      </CardContent>
      <CardFooter className="p-2 border-t bg-muted/50">
         <div className="flex w-full gap-2">
            <Button size="sm" variant="ghost" className="w-full" asChild>
                <Link href={`/notes/${noteId}`}>Preview</Link>
            </Button>
            <Button size="sm" variant={isSaved ? "secondary" : "ghost"} className="w-full" onClick={handleSaveToggle} disabled={!user || user.isAnonymous}>
                <Bookmark className={cn("mr-2 h-4 w-4", isSaved && "fill-current")}/> {isSaved ? 'Saved' : 'Save'}
            </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
