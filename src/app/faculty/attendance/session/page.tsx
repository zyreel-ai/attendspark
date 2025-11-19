
'use client';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import LiveSession from '@/components/faculty/LiveSession';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface ClassSession {
    id: string;
    sessionId: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
    expiryTimestamp: string;
    uniqueCode: string;
    ultrasonicToken: string;
    createdAt: any;
    classId: string;
}

function PageLoadingSkeleton() {
    return (
        <div className="flex min-h-screen items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-full animate-spin" />
                <p>Loading Session...</p>
            </div>
        </div>
    )
}

function LiveSessionPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const sessionId = searchParams.get('sessionId');

  const sessionDocRef = useMemoFirebase(() => {
      if (!firestore || !sessionId) return null;
      return doc(firestore, 'sessions', sessionId);
  }, [firestore, sessionId]);

  const { data: session, isLoading: isSessionLoading } = useDoc<ClassSession>(sessionDocRef);

  if (isSessionLoading) {
    return <PageLoadingSkeleton />;
  }
  
  if (!session && !isSessionLoading) {
       return (
        <div className="flex min-h-screen flex-col items-center justify-center p-4">
            <Card className="w-full max-w-md text-center p-6">
                <CardTitle>Session Not Found</CardTitle>
                <CardDescription className="mt-2">This session may have expired or is invalid.</CardDescription>
                <Button onClick={() => router.push('/faculty/dashboard')} className="mt-4">
                    Return to Dashboard
                </Button>
            </Card>
        </div>
       )
  }

  return <LiveSession session={session} />;
}

export default function LiveSessionPage() {
    return (
        <Suspense fallback={<PageLoadingSkeleton />}>
            <LiveSessionPageContent />
        </Suspense>
    )
}
