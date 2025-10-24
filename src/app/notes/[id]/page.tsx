'use client';

import DashboardLayout from "@/components/layout/dashboard-layout";
import { Note } from "@/lib/placeholder-data";
import { notFound, useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Download, Bookmark, Calendar, User, MessageCircle, Send, Loader2, Share2, ArrowLeft } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ShareDialog } from "@/components/share-dialog";
import { useDoc, useFirestore } from "@/firebase";
import { doc } from "firebase/firestore";
import { useMemoFirebase, useAuthUser } from "@/firebase/provider";

export default function NotePreviewPage() {
  const params = useParams();
  const router = useRouter();
  const { id } = params;
  const firestore = useFirestore();
  const { user: currentUser } = useAuthUser();

  const noteRef = useMemoFirebase(
    () => (firestore && id ? doc(firestore, "notes", id as string) : null),
    [firestore, id]
  );
  
  const { data: note, isLoading: isLoadingNote } = useDoc<Note>(noteRef);

  if (isLoadingNote) {
    return (
        <DashboardLayout>
            <div className="flex justify-center items-center h-full">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        </DashboardLayout>
    )
  }

  if (!note) {
    notFound();
  }

  const formattedUploadDate = note.uploadDate?.toDate ? note.uploadDate.toDate().toLocaleDateString() : new Date(note.uploadDate).toLocaleDateString();

  return (
    <DashboardLayout showBackButton>
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
            
            {/* Note Header */}
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold font-headline leading-tight tracking-tight">{note.title}</h1>
                <Badge variant="secondary" className="w-fit">{note.subjectName}</Badge>
            </div>

            {/* File Preview */}
            <Card className="overflow-hidden">
                <CardContent className="p-0">
                    <div className="w-full aspect-[16/9] bg-muted rounded-lg flex items-center justify-center border">
                        <Image
                        alt={`Preview of ${note.title}`}
                        className="object-contain max-h-full max-w-full"
                        height="720"
                        src={note.fileUrl}
                        width="1280"
                        data-ai-hint={note.thumbnailImageHint}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Comments Section */}
            <Card>
                <CardHeader>
                <CardTitle className="flex items-center gap-2"><MessageCircle /> Comments</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    {currentUser && !currentUser.isAnonymous && (
                        <div className="flex gap-4">
                            <Avatar>
                                <AvatarImage src={currentUser.photoURL || ''} alt={currentUser.displayName || 'User'} />
                                <AvatarFallback>{currentUser.displayName?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="w-full">
                                <Textarea placeholder="Write a comment..." className="mb-2"/>
                                <Button><Send className="mr-2 h-4 w-4" /> Post Comment</Button>
                            </div>
                        </div>
                    )}
                    {/* Example Comment */}
                    <div className="flex gap-4">
                        <Avatar>
                            <AvatarFallback>J</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-semibold">Jane Doe <span className="text-xs font-normal text-muted-foreground ml-2">2 days ago</span></p>
                            <p>This is super helpful, thanks for sharing!</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>

        {/* Side Info & Actions */}
        <div className="lg:col-span-1 space-y-6">
          <div className="sticky top-20">
            {/* Actions Bar */}
            <Card>
              <CardContent className="p-4 grid grid-cols-3 gap-2">
                  <Button variant="outline" className="flex-1"><Download /> <span className="hidden sm:inline-block ml-2">Download</span></Button>
                  <Button variant="outline" className="flex-1"><Bookmark /> <span className="hidden sm:inline-block ml-2">Save</span></Button>
                  <ShareDialog noteId={note.id}>
                    <Button variant="outline" className="flex-1"><Share2 /> <span className="hidden sm:inline-block ml-2">Share</span></Button>
                  </ShareDialog>
              </CardContent>
            </Card>

            {/* Details Card */}
            <Card className="mt-6">
                <CardHeader>
                    <CardTitle>Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                    <div className="flex items-center gap-3">
                        <User className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Uploaded by</p>
                            <div className="flex items-center gap-2 font-semibold">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={note.uploaderAvatar} alt={note.uploaderName}/>
                                    <AvatarFallback>{note.uploaderName.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <span>{note.uploaderName}</span>
                            </div>
                        </div>
                    </div>
                    <Separator />
                    <div className="flex items-center gap-3">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Upload Date</p>
                            <p className="font-semibold">{formattedUploadDate}</p>
                        </div>
                    </div>
                    <Separator />
                    <div className="flex items-center gap-3">
                        <Download className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Downloads</p>
                            <p className="font-semibold">{note.downloadCount}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
