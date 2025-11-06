'use client';

import { useState, useEffect } from 'react';
import { useAuth, useFirebaseApp } from '@/firebase';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { signInAnonymously, type User } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

export default function FileLockPage() {
  const { toast } = useToast();
  const auth = useAuth();
  const firebaseApp = useFirebaseApp();
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [downloadURL, setDownloadURL] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (auth) {
      const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
        if (currentUser) {
          setUser(currentUser);
        } else {
          try {
            // Use non-blocking sign-in
            await signInAnonymously(auth);
            // The onAuthStateChanged will handle setting the user
          } catch (error) {
            console.error("Anonymous sign-in failed", error);
            toast({
              variant: "destructive",
              title: "Authentication Failed",
              description: "Could not sign you in anonymously. Please try again.",
            });
          }
        }
        setIsAuthLoading(false);
      });
      return () => unsubscribe();
    }
  }, [auth, toast]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setFile(event.target.files[0]);
      setDownloadURL(null);
      setUploadProgress(null);
    }
  };

  const handleUpload = () => {
    if (!file || !user) {
      toast({
        variant: "destructive",
        title: "Upload Error",
        description: "Please select a file to upload and ensure you are signed in.",
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setDownloadURL(null);

    if (!firebaseApp) {
        toast({
            variant: "destructive",
            title: "Configuration Error",
            description: "Firebase is not configured correctly.",
        });
        setIsUploading(false);
        return;
    }

    const storage = getStorage(firebaseApp);
    // Create a storage reference with a user-specific path
    const storageRef = ref(storage, `uploads/${user.uid}/${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setUploadProgress(progress);
      },
      (error) => {
        console.error("Upload failed:", error);
        setIsUploading(false);
        setUploadProgress(null);
        toast({
          variant: "destructive",
          title: "Upload Failed",
          description: error.message || "Your file could not be uploaded. Please check your network and security rules.",
        });
      },
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((url) => {
          setDownloadURL(url);
          setIsUploading(false);
          toast({
            title: "Upload Complete",
            description: "Your file has been successfully uploaded and locked.",
          });
        });
      }
    );
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Secure File Lock</CardTitle>
          <CardDescription>
            Upload a file to your private, locked storage. Only you can access it.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
           {isAuthLoading ? (
             <p className="text-sm text-muted-foreground">Authenticating...</p>
           ) : user ? (
            <p className="text-sm text-muted-foreground">Signed in as: {user.uid}</p>
           ): (
            <p className="text-sm text-destructive">Authentication failed.</p>
           )}
          <div className="grid w-full max-w-sm items-center gap-1.5">
            <Label htmlFor="file-upload">Choose File</Label>
            <Input id="file-upload" type="file" onChange={handleFileChange} disabled={isUploading || isAuthLoading} />
          </div>
          {uploadProgress !== null && (
            <div>
                <Progress value={uploadProgress} className="w-full" />
                <p className="text-sm text-center mt-2">{Math.round(uploadProgress)}%</p>
            </div>
          )}
          {downloadURL && (
            <div className="space-y-2">
                <Label>File Locked & Secured</Label>
                <Input type="text" readOnly value={downloadURL} />
                <p className='text-xs text-muted-foreground'>This URL is private and secure.</p>
            </div>
          )}
        </CardContent>
        <CardFooter>
          <Button onClick={handleUpload} disabled={!file || isUploading || isAuthLoading} className="w-full">
            {isUploading ? 'Uploading...' : 'Upload & Lock File'}
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
