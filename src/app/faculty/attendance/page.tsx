
'use client';
import { useState, useMemo, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFirestore, useUser, setDocumentNonBlocking } from '@/firebase';
import { collection, doc, serverTimestamp, query, getDocs, where, limit } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function generateUniqueCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function AttendanceSetup() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const { user } = useUser();
  const [duration, setDuration] = useState(15);
  
  const classId = searchParams.get('classId');
  const subject = searchParams.get('subject');
  const courseCode = searchParams.get('courseCode');

  useEffect(() => {
    if (!classId || !subject || !courseCode) {
        toast.error("No class selected. Redirecting to dashboard.");
        router.push('/faculty/dashboard');
    }
  }, [classId, subject, courseCode, router]);

  const startAttendanceSession = async () => {
    if (!user || !classId || !subject || !courseCode || !firestore) {
        toast.error("Missing required information to start the session.");
        return;
    }
    
    const sessionsRef = collection(firestore, 'classSessions');
    const q = query(
        sessionsRef, 
        where('classId', '==', classId), 
        where('expiryTimestamp', '>', new Date().toISOString()),
        limit(1)
    );
    
    const existingSessionsSnapshot = await getDocs(q);

    if (!existingSessionsSnapshot.empty) {
        const activeSessionForThisClass = existingSessionsSnapshot.docs[0];
        toast.warning("An active session for this class already exists.", {
            action: {
                label: "Go to Session",
                onClick: () => router.push(`/faculty/attendance/session?sessionId=${activeSessionForThisClass.id}`),
            },
        });
        return;
    }

    const sessionDocRef = doc(collection(firestore, 'classSessions'));
    const newSessionId = sessionDocRef.id;

    const generationTimestamp = new Date();
    const expiryTimestamp = new Date(generationTimestamp.getTime() + duration * 60 * 1000); 

    const sessionData = {
      sessionId: newSessionId,
      facultyId: user.uid,
      facultyName: user.displayName || 'Faculty',
      classId: classId,
      subject: subject,
      courseCode: courseCode,
      generationTimestamp: generationTimestamp.toISOString(),
      expiryTimestamp: expiryTimestamp.toISOString(),
      createdAt: serverTimestamp(),
      uniqueCode: generateUniqueCode(),
    };
    
    setDocumentNonBlocking(sessionDocRef, sessionData);

    router.push(`/faculty/attendance/session?sessionId=${newSessionId}`);
  };


  return (
    <div className="container mx-auto p-4 animate-fadeIn flex flex-col items-center justify-center min-h-screen">
       <div className="w-full max-w-md">
         <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/faculty/dashboard')}
            className="mb-4"
        >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
        </Button>
        <div className="text-center p-8 border rounded-lg shadow-lg bg-card">
            <h1 className="text-2xl font-bold mb-2">{subject} ({courseCode})</h1>
            <p className="text-muted-foreground mb-6">
                You are about to start a new attendance session for this class. Set the duration below.
            </p>
            <div className="mb-6">
                <Label htmlFor="duration" className="mb-2 block">Session Duration (minutes)</Label>
                <Input 
                    id="duration"
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(parseInt(e.target.value, 10) || 1)}
                    min="1"
                    max="60"
                    className="w-40 mx-auto text-center"
                />
            </div>
            <Button
                onClick={startAttendanceSession}
                className="w-full bg-primary hover:bg-primary/90"
                size="lg"
            >
                Start Live Session
            </Button>
        </div>
      </div>
    </div>
  );
}

export default function AttendanceSetupPage() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>}>
            <AttendanceSetup />
        </Suspense>
    )
}
