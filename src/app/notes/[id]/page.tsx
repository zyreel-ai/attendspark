'use client';

import DashboardLayout from "@/components/layout/dashboard-layout";
import { Note, Uploader } from "@/lib/placeholder-data";
import { notFound, useParams } from "next/navigation";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Download, Bookmark, Calendar, User, MessageCircle, Send, Loader2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ShareDialog } from "@/components/share-dialog";
import { useDoc, useFirestore } from "@/firebase";
import { doc } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { useUser } from "@/firebase/auth/use-user";

export default function NotePreviewPage() {
  const params = useParams();
  const { id } = params;
  const firestore = useFirestore();
  const { user: currentUser } = useUser();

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
  
  const uploader: Uploader = {
      id: note.uploaderId,
      name: note.uploaderName,
      avatarUrl: note.uploaderAvatar,
      imageHint: "person portrait",
  }

  const formattedUploadDate = note.uploadDate?.toDate ? note.uploadDate.toDate().toLocaleDateString() : new Date(note.uploadDate).toLocaleDateString();

  return (
    <DashboardLayout>
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                    <Badge variant="secondary" className="w-fit mb-2">{note.subjectName}</Badge>
                    <CardTitle className="text-3xl font-bold font-headline">{note.title}</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">{note.description}</p>
                </CardContent>
            </Card>

          <Card>
            <CardHeader>
              <CardTitle>Note Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="w-full aspect-video bg-muted rounded-lg flex items-center justify-center border">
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

           <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><MessageCircle /> Comments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {currentUser && (
                    <div className="flex gap-4">
                        <Avatar>
                            <AvatarImage src={currentUser.photoURL || ''} alt={currentUser.name} />
                            <AvatarFallback>{currentUser.name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="w-full">
                            <Textarea placeholder="Write a comment..." className="mb-2"/>
                            <Button><Send className="mr-2 h-4 w-4" /> Post Comment</Button>
                        </div>
                    </div>
                )}
                <Separator />
                {/* Example comment */}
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

        <div className="md:col-span-1 space-y-6">
            <div className="sticky top-6">
                 <Card>
                    <CardHeader>
                        <CardTitle>Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-2">
                        <Button variant="outline"><Download className="mr-2 h-4 w-4" /> Download</Button>
                        <Button variant="outline"><Bookmark className="mr-2 h-4 w-4" /> Save</Button>
                        <div className="col-span-2">
                            <ShareDialog noteId={note.id} />
                        </div>
                    </CardContent>
                </Card>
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
                                        <AvatarImage src={uploader.avatarUrl} alt={uploader.name} data-ai-hint={uploader.imageHint} />
                                        <AvatarFallback>{uploader.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <span>{uploader.name}</span>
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
