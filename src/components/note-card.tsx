import Image from "next/image";
import Link from "next/link";
import type { Note, FavoriteNote } from "@/lib/placeholder-data";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Eye, Bookmark, User, Calendar, Star, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { useAuthUser, useFirestore } from "@/firebase";
import { doc, deleteDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";

type NoteCardProps = {
  note: Note | FavoriteNote;
  className?: string;
  isSavedNote?: boolean;
};

export function NoteCard({ note, className, isSavedNote = false }: NoteCardProps) {
  const { user } = useAuthUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  // Type guard to check if it's a FavoriteNote
  const isFavoriteNote = (n: Note | FavoriteNote): n is FavoriteNote => 'noteId' in n;

  const noteId = isFavoriteNote(note) ? note.noteId : note.id;
  const uploadDate = 'uploadDate' in note ? note.uploadDate : null;
  const saveDate = 'saveDate' in note ? note.saveDate : null;

  const formattedDate = (date: any) => {
    if (!date) return 'N/A';
    return date.toDate ? date.toDate().toLocaleDateString() : new Date(date).toLocaleDateString();
  };

  const handleRemove = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!user || !firestore || !isFavoriteNote(note)) return;

    try {
        const favDocRef = doc(firestore, "users", user.uid, "favoriteNotes", note.id);
        await deleteDoc(favDocRef);
        toast({ title: "Removed", description: "Note removed from your saved list." });
    } catch (error) {
        console.error("Error removing saved note:", error);
        toast({ title: "Error", description: "Could not remove the note.", variant: "destructive" });
    }
  }

  return (
    <Card className={`flex flex-col overflow-hidden transition-all hover:shadow-lg ${className}`}>
      <CardHeader className="p-0 relative">
        <Link href={`/notes/${noteId}`}>
          <Image
            alt={note.title}
            className="aspect-video w-full object-cover"
            height="225"
            src={note.thumbnailUrl}
            width="400"
            data-ai-hint={'thumbnailImageHint' in note ? note.thumbnailImageHint : ''}
            unoptimized
          />
        </Link>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <Badge variant="outline" className="mb-2">{note.subjectName}</Badge>
        <CardTitle className="text-lg font-bold line-clamp-2 leading-tight">
          <Link href={`/notes/${noteId}`} className="hover:text-primary transition-colors">{note.title}</Link>
        </CardTitle>
        {'description' in note && (
            <CardDescription className="mt-2 line-clamp-2">
                {note.description}
            </CardDescription>
        )}
        
        {'uploaderName' in note && (
            <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                    <AvatarImage src={'uploaderAvatar' in note ? note.uploaderAvatar : ''} alt={note.uploaderName} />
                    <AvatarFallback>{note.uploaderName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <span>{note.uploaderName}</span>
                </div>
            </div>
        )}
      </CardContent>
      <CardFooter className="p-4 pt-0 grid gap-2">
         <div className="flex items-center gap-4 text-sm text-muted-foreground">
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
         <div className="flex w-full gap-2 mt-2">
            <Button size="sm" variant="outline" className="w-full" asChild>
                <Link href={`/notes/${noteId}`}><Eye className="mr-2 h-4 w-4" />Preview</Link>
            </Button>
            {isSavedNote ? (
                 <Button size="sm" variant="destructive" className="w-full" onClick={handleRemove}>
                    <Trash2 className="mr-2 h-4 w-4" />Remove
                </Button>
            ) : (
                <Button size="sm" variant="outline" className="w-full" asChild>
                     <Link href={`/notes/${noteId}`}><Download className="mr-2 h-4 w-4" />Download</Link>
                </Button>
            )}
        </div>
      </CardFooter>
    </Card>
  );
}
