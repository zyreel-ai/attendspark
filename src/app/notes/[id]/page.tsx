'use client';

import DashboardLayout from "@/components/layout/dashboard-layout";
import { Note, Comment, FavoriteNote } from "@/lib/placeholder-data";
import { notFound, useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Download, Bookmark, Calendar, User, MessageCircle, Send, Loader2, ShareSquare, Trash2, Eye } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ShareDialog } from "@/components/share-dialog";
import { useCollection, useDoc, useFirestore } from "@/firebase";
import { doc, collection, addDoc, serverTimestamp, increment, updateDoc, deleteDoc, query, where, getDocs, writeBatch } from "firebase/firestore";
import { useMemoFirebase, useAuthUser } from "@/firebase/provider";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

const isImageFile = (url: string) => {
    return /\.(jpg|jpeg|png|gif)$/i.test(url);
}

export default function NotePreviewPage() {
  const params = useParams();
  const router = useRouter();
  const { id } = params;
  const firestore = useFirestore();
  const { user: currentUser } = useAuthUser();
  const { toast } = useToast();

  const [commentText, setCommentText] = useState("");
  const [isCommenting, setIsCommenting] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [favoriteNoteId, setFavoriteNoteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const noteRef = useMemoFirebase(
    () => (firestore && id ? doc(firestore, "notes", id as string) : null),
    [firestore, id]
  );
  
  useEffect(() => {
    if (noteRef) {
        updateDoc(noteRef, { viewCount: increment(1) }).catch(console.error);
    }
  }, [noteRef])

  const commentsCollectionRef = useMemoFirebase(
    () => (noteRef ? collection(noteRef, "comments") : null),
    [noteRef]
  );

  const favoriteNotesCollectionRef = useMemoFirebase(
    () => (firestore && currentUser ? collection(firestore, "users", currentUser.uid, "favoriteNotes") : null),
    [firestore, currentUser]
  );

  const favoriteNoteQuery = useMemoFirebase(() => {
    if (!favoriteNotesCollectionRef || !id) return null;
    return query(favoriteNotesCollectionRef, where("noteId", "==", id as string));
  }, [favoriteNotesCollectionRef, id]);

  const { data: favoriteNotes } = useCollection<FavoriteNote>(favoriteNoteQuery);

  useEffect(() => {
    if (favoriteNotes && favoriteNotes.length > 0) {
      setIsSaved(true);
      setFavoriteNoteId(favoriteNotes[0].id);
    } else {
      setIsSaved(false);
      setFavoriteNoteId(null);
    }
  }, [favoriteNotes]);

  const { data: note, isLoading: isLoadingNote } = useDoc<Note>(noteRef);
  const { data: comments, isLoading: isLoadingComments } = useCollection<Comment>(commentsCollectionRef);
  
  const isOwner = currentUser && note && currentUser.uid === note.uploaderId;

  const handlePostComment = async () => {
    if (!commentText.trim() || !currentUser || !commentsCollectionRef) return;
    setIsCommenting(true);
    try {
      await addDoc(commentsCollectionRef, {
        text: commentText,
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        authorAvatar: currentUser.photoURL || '',
        createdAt: serverTimestamp(),
        id: ''
      });
      setCommentText("");
    } catch (error) {
      console.error("Error posting comment:", error);
      toast({ title: "Error", description: "Could not post comment.", variant: "destructive" });
    } finally {
      setIsCommenting(false);
    }
  };
  
  const handleDownload = () => {
    if (!note || !noteRef) return;
    
    window.open(note.fileUrl, '_blank');
    
    // Non-blocking update
    updateDoc(noteRef, {
      downloadCount: increment(1)
    }).catch(console.error);

    toast({ title: "Downloading...", description: "Your download will begin shortly." });
  };

  const handleSaveToggle = async () => {
    if (!currentUser || !note || !favoriteNotesCollectionRef || !firestore) {
        toast({ title: "Please log in", description: "You need to be logged in to save notes.", variant: "destructive" });
        return;
    }

    if (isSaved && favoriteNoteId) {
        // Unsave
        try {
            const favDocRef = doc(firestore, "users", currentUser.uid, "favoriteNotes", favoriteNoteId);
            await deleteDoc(favDocRef);
            toast({ title: "Unsaved", description: "Note removed from your library." });
        } catch (error) {
            console.error("Error unsaving note:", error);
            toast({ title: "Error", description: "Could not remove note from library.", variant: "destructive" });
        }
    } else {
        // Save
        try {
            await addDoc(favoriteNotesCollectionRef, {
                noteId: note.id,
                title: note.title,
                subjectName: note.subjectName,
                thumbnailUrl: note.thumbnailUrl,
                saveDate: serverTimestamp(),
                id: ''
            });
            toast({ title: "Saved!", description: "Note added to your library." });
        } catch (error) {
            console.error("Error saving note:", error);
            toast({ title: "Error", description: "Could not save note.", variant: "destructive" });
        }
    }
  };

  const handleDeleteNote = async () => {
    if (!isOwner || !noteRef || !firestore || !note) return;
    
    const confirmed = window.confirm("Are you sure you want to permanently delete this note and all associated favorites? This action cannot be undone.");
    if (!confirmed) return;

    setIsDeleting(true);
    
    try {
      const batch = writeBatch(firestore);

      // 1. Delete the main note document
      batch.delete(noteRef);

      // 2. Query all users and delete the favorite note from their subcollection
      const usersCollectionRef = collection(firestore, 'users');
      const usersSnapshot = await getDocs(usersCollectionRef);

      for (const userDoc of usersSnapshot.docs) {
          const userFavNotesCollection = collection(firestore, "users", userDoc.id, "favoriteNotes");
          const favNoteQuery = query(userFavNotesCollection, where("noteId", "==", note.id));
          const favNotesSnapshot = await getDocs(favNoteQuery);
          favNotesSnapshot.forEach(favDoc => {
              batch.delete(favDoc.ref);
          });
      }
      
      // Commit the batch
      await batch.commit();

      toast({ title: "Note Deleted", description: "The note has been permanently removed." });
      router.push('/profile');

    } catch (error: any) {
      console.error("Error deleting note:", error);
      toast({ title: "Error", description: `Could not delete note: ${error.message}`, variant: "destructive" });
      setIsDeleting(false);
    }
  }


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

  const formattedUploadDate = note.uploadDate?.toDate ? note.uploadDate.toDate().toLocaleDateString() : 'N/A';
  const fileIsImage = isImageFile(note.fileUrl);

  return (
    <DashboardLayout showBackButton>
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
            
            {/* Note Header */}
            <div className="flex flex-col gap-2">
                <div className="flex justify-between items-start">
                    <h1 className="text-3xl font-bold font-headline leading-tight tracking-tight">{note.title}</h1>
                    {note.status === 'draft' && <Badge variant="outline">Draft</Badge>}
                </div>
                <Badge variant="secondary" className="w-fit">{note.subjectName}</Badge>
            </div>

            {/* File Preview */}
            <Card className="overflow-hidden">
                <CardContent className="p-0">
                    <div className="w-full aspect-[16/9] bg-muted rounded-lg flex items-center justify-center border relative">
                        {fileIsImage ? (
                             <Image
                                alt={`Preview of ${note.title}`}
                                className="object-contain"
                                fill
                                src={note.fileUrl}
                                data-ai-hint={note.thumbnailImageHint}
                                />
                        ): (
                            <div className="text-center text-muted-foreground p-8">
                                <p className='font-bold text-lg'>No preview available for this file type.</p>
                                <Button onClick={handleDownload} className="mt-4">
                                    <Download className="mr-2 h-4 w-4"/> Download File
                                </Button>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Comments Section */}
            <Card>
                <CardHeader>
                <CardTitle className="flex items-center gap-2"><MessageCircle /> Comments ({comments?.length || 0})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    {currentUser && !currentUser.isAnonymous && (
                        <div className="flex gap-4">
                            <Avatar>
                                <AvatarImage src={currentUser.photoURL || ''} alt={currentUser.displayName || 'User'} />
                                <AvatarFallback>{currentUser.displayName?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="w-full">
                                <Textarea 
                                  placeholder="Write a comment..." 
                                  className="mb-2"
                                  value={commentText}
                                  onChange={(e) => setCommentText(e.target.value)}
                                  disabled={isCommenting}
                                />
                                <Button onClick={handlePostComment} disabled={isCommenting || !commentText.trim()}>
                                  {isCommenting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                                  Post Comment
                                </Button>
                            </div>
                        </div>
                    )}
                    {isLoadingComments ? (
                      <div className="flex items-center justify-center p-4"><Loader2 className="h-6 w-6 animate-spin"/></div>
                    ) : comments && comments.length > 0 ? (
                        comments.map(comment => (
                          <div key={comment.id} className="flex gap-4">
                              <Avatar>
                                  <AvatarImage src={comment.authorAvatar} alt={comment.authorName}/>
                                  <AvatarFallback>{comment.authorName.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div>
                                  <p className="font-semibold">{comment.authorName} <span className="text-xs font-normal text-muted-foreground ml-2">{comment.createdAt?.toDate().toLocaleDateString()}</span></p>
                                  <p>{comment.text}</p>
                              </div>
                          </div>
                        ))
                    ) : (
                      <p className="text-center text-muted-foreground py-4">No comments yet. Be the first to share your thoughts!</p>
                    )}
                </CardContent>
            </Card>
        </div>

        {/* Side Info & Actions */}
        <div className="lg:col-span-1 space-y-6">
          <div className="sticky top-20">
            {/* Actions Bar */}
            <Card>
              <CardContent className="p-4 grid grid-cols-3 gap-2">
                  <Button variant="outline" className="flex-1" onClick={handleDownload}><Download /> <span className="hidden sm:inline-block ml-2">Download</span></Button>
                  <Button variant={isSaved ? "secondary" : "outline"} className="flex-1" onClick={handleSaveToggle} disabled={!currentUser || currentUser.isAnonymous}>
                    <Bookmark className={isSaved ? "fill-current" : ""} /> 
                    <span className="hidden sm:inline-block ml-2">{isSaved ? "Saved" : "Save"}</span>
                  </Button>
                  <ShareDialog noteId={note.id}>
                    <Button variant="outline" className="flex-1"><ShareSquare /> <span className="hidden sm:inline-block ml-2">Share</span></Button>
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
                            <p className="font-semibold">{note.downloadCount || 0}</p>
                        </div>
                    </div>
                     <Separator />
                    <div className="flex items-center gap-3">
                        <Eye className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Views</p>
                            <p className="font-semibold">{note.viewCount || 0}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {isOwner && (
              <Card className="mt-6 border-destructive">
                <CardHeader>
                  <CardTitle className="text-destructive">Danger Zone</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">Deleting this note is a permanent action and cannot be undone.</p>
                  <Button variant="destructive" className="w-full" onClick={handleDeleteNote} disabled={isDeleting}>
                    {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                    Delete this Note
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

    