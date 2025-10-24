import Link from "next/link";
import type { Note, FavoriteNote } from "@/lib/placeholder-data";
import {
  Card,
  CardContent,
  CardFooter,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Calendar, User, Bookmark } from "lucide-react";
import { useAuthUser, useFirestore } from "@/firebase";
import { doc, deleteDoc, addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

type NoteCardProps = {
  note: Note | FavoriteNote;
  className?: string;
  isSavedNote?: boolean;
};

export function NoteCard({ note, className, isSavedNote = false }: NoteCardProps) {
  const { user } = useAuthUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSaved, setIsSaved] = useState(isSavedNote);


  const isFavoriteNote = (n: Note | FavoriteNote): n is FavoriteNote => 'noteId' in n;

  const noteId = isFavoriteNote(note) ? note.noteId : note.id;
  const uploadDate = 'uploadDate' in note ? note.uploadDate : null;
  const saveDate = 'saveDate' in note ? note.saveDate : null;

  const formattedDate = (date: any) => {
    if (!date) return 'N/A';
    const d = date.toDate ? date.toDate() : new Date(date);
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
  };
  
  const handleRemove = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!user || !firestore || !isFavoriteNote(note)) return;

    try {
        const favDocRef = doc(firestore, "users", user.uid, "favoriteNotes", note.id);
        await deleteDoc(favDocRef);
        setIsSaved(false);
        toast({ title: "Removed", description: "Note removed from your saved list." });
    } catch (error) {
        console.error("Error removing saved note:", error);
        toast({ title: "Error", description: "Could not remove the note.", variant: "destructive" });
    }
  }

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
     if (!user || !firestore || isFavoriteNote(note)) return;

    try {
        const favoriteNotesCollectionRef = collection(firestore, "users", user.uid, "favoriteNotes");
        await addDoc(favoriteNotesCollectionRef, {
            noteId: note.id,
            title: note.title,
            subjectName: note.subjectName,
            thumbnailUrl: note.thumbnailUrl,
            saveDate: serverTimestamp()
        });
        setIsSaved(true);
        toast({ title: "Saved!", description: "Note added to your library." });
    } catch (error) {
        console.error("Error saving note:", error);
        toast({ title: "Error", description: "Could not save note.", variant: "destructive" });
    }
  }


  return (
    <Card className={`flex flex-col overflow-hidden transition-all hover:shadow-lg ${className}`}>
      <CardContent className="p-4 flex-grow">
        <CardTitle className="text-lg font-bold line-clamp-2 leading-tight mb-2">
          <Link href={`/notes/${noteId}`} className="hover:text-primary transition-colors">{note.title}</Link>
        </CardTitle>
        {'description' in note && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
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
              <span>{isSavedNote ? `Saved ${formattedDate(saveDate)}` : formattedDate(uploadDate)}</span>
            </div>
            {'downloadCount' in note && (
                <div className="flex items-center gap-1">
                <Download className="h-4 w-4" />
                <span>{note.downloadCount}</span>
                </div>
            )}
         </div>
      </CardContent>
      <CardFooter className="p-2 border-t bg-muted/50">
         <div className="flex w-full gap-2">
            <Button size="sm" variant="ghost" className="w-full" asChild>
                <Link href={`/notes/${noteId}`}>Preview</Link>
            </Button>
            {isSaved ? (
                 <Button size="sm" variant="secondary" className="w-full" onClick={handleRemove}>
                    <Bookmark className="mr-2 h-4 w-4 fill-current"/> Saved
                </Button>
            ) : (
                <Button size="sm" variant="ghost" className="w-full" onClick={handleSave} disabled={!user || user.isAnonymous}>
                     <Bookmark className="mr-2 h-4 w-4"/> Save
                </Button>
            )}
        </div>
      </CardFooter>
    </Card>
  );
}
