import Image from "next/image";
import Link from "next/link";
import type { Note } from "@/lib/placeholder-data";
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
import { Download, Eye, Bookmark, User, Calendar, Star } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

type NoteCardProps = {
  note: Note;
  className?: string;
};

export function NoteCard({ note, className }: NoteCardProps) {
    const formattedDate = note.uploadDate?.toDate ? note.uploadDate.toDate().toLocaleDateString() : 'Just now';

  return (
    <Card className={`flex flex-col overflow-hidden transition-all hover:shadow-lg ${className}`}>
      <CardHeader className="p-0 relative">
        <Link href={`/notes/${note.id}`}>
          <Image
            alt={note.title}
            className="aspect-video w-full object-cover"
            height="225"
            src={note.thumbnailUrl}
            width="400"
            data-ai-hint={note.thumbnailImageHint}
          />
        </Link>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <Badge variant="outline" className="mb-2">{note.subjectName}</Badge>
        <CardTitle className="text-lg font-bold line-clamp-2 leading-tight">
          <Link href={`/notes/${note.id}`} className="hover:text-primary transition-colors">{note.title}</Link>
        </CardTitle>
        <CardDescription className="mt-2 line-clamp-2">
          {note.description}
        </CardDescription>
        
        <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={note.uploaderAvatar} alt={note.uploaderName} />
              <AvatarFallback>{note.uploaderName.charAt(0)}</AvatarFallback>
            </Avatar>
            <span>{note.uploaderName}</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0 grid gap-2">
         <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>{formattedDate}</span>
            </div>
            <div className="flex items-center gap-1">
              <Download className="h-4 w-4" />
              <span>{note.downloadCount}</span>
            </div>
         </div>
         <div className="flex w-full gap-2 mt-2">
            <Button size="sm" variant="outline" className="w-full" asChild>
                <Link href={`/notes/${note.id}`}><Eye className="mr-2 h-4 w-4" />Preview</Link>
            </Button>
            <Button size="sm" variant="outline" className="w-full">
                <Download className="mr-2 h-4 w-4" />Download
            </Button>
            <Button size="sm" variant="outline">
                <Bookmark className="h-4 w-4" />
            </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
