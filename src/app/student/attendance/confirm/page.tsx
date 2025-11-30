
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useDoc, useUser, useMemoFirebase } from '@/firebase';
import { doc, getFunctions, httpsCallable } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import LoadingSpinner from '@/components/LoadingSpinner';
import { getDeviceFingerprint } from '@/lib/device-fingerprint';
import { toast } from 'sonner';

interface QrData {
    sessionId: string;
    // These fields are no longer needed on the client, but keeping the interface for parsing
    subject?: string;
    courseCode?: string;
    facultyName?: string;
    expiresAt?: { toDate: () => Date };
    issuedAt?: { toDate: () => Date };
    sig?: string;
}

interface SessionDoc {
    status: 'active' | 'ended';
    expiresAt: { toDate: () => Date };
    subject: string;
    courseCode: string;
    facultyName: string;
}

function setAndRedirect(message: string, success: boolean, router: ReturnType<typeof useRouter>) {
    localStorage.setItem('attendanceStatus', JSON.stringify({ success, message }));
    router.replace('/student/attendance/status');
}

function ConfirmAttendance() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user } = useUser();
  const functions = getFunctions();
  
  const [qrData, setQrData] = useState<QrData | null>(null);
  const [qrDataString, setQrDataString] = useState<string | null>(null);
  const [audioToken, setAudioToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dataString = localStorage.getItem('qrData');
    const token = localStorage.getItem('audioToken');
    if (dataString && token) {
      try {
        const parsedData = JSON.parse(dataString);
        if(parsedData.sessionId) {
            setQrData(parsedData);
            setQrDataString(dataString);
            setAudioToken(token);
        } else {
             setAndRedirect('Invalid QR Code content.', false, router);
        }
      } catch {
         setAndRedirect('Malformed QR Code data.', false, router);
      }
    } else {
      router.replace('/student/attendance');
    }
  }, [router]);
  
  const sessionDocRef = useMemoFirebase(() => {
      if (!firestore || !qrData) return null;
      return doc(firestore, 'sessions', qrData.sessionId);
  }, [firestore, qrData]);

  const { data: sessionDoc, isLoading: isSessionLoading } = useDoc<SessionDoc>(sessionDocRef);

  const handleConfirm = async () => {
    setIsLoading(true);
    setError(null);

    if (!qrData || !qrDataString || !firestore || !user) {
      setAndRedirect("Missing required data. Please scan again.", false, router);
      return;
    }
    
    // Client-side check before calling the function
    if (!sessionDoc) {
        setAndRedirect("Session not found or has ended. Please scan a new code.", false, router);
        return;
    }

    if (sessionDoc.status === 'ended') {
      setAndRedirect("This session has already ended.", false, router);
      return;
    }

    if (new Date() > sessionDoc.expiresAt.toDate()) {
        setAndRedirect("This session has expired. Please ask faculty to regenerate the code.", false, router);
        return;
    }

    try {
      const deviceFingerprint = await getDeviceFingerprint();
      const verifyAttendance = httpsCallable(functions, 'verifyAttendance');
      
      const evidence = {
          deviceId: deviceFingerprint,
          qrBlobHash: `client_hash_${qrData.sig}`,
          audioPacketHash: audioToken ? `client_hash_${audioToken}` : null,
          motionScore: 0.95, 
          cameraIntegrityScore: 1.0,
      };

      const result: any = await verifyAttendance({
          qrJson: qrDataString,
          evidence: evidence,
      });

      if (result.data.ok) {
        setAndRedirect(`Verified for ${sessionDoc.subject}!`, true, router);
      } else {
        throw new Error(result.data.error || "Verification failed on the server.");
      }

    } catch (e: any) {
      console.error("Error verifying attendance: ", e);
      const errorMessage = e.details?.message || e.message || 'Failed to record attendance.';
      setAndRedirect(errorMessage, false, router);
    } finally {
        localStorage.removeItem('qrData');
        localStorage.removeItem('audioToken');
        setIsLoading(false);
    }
  };
  
  if (!qrData || isSessionLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!sessionDoc) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center p-4">
            <Card className="w-full max-w-md text-center">
                 <CardHeader>
                    <CardTitle>Session Not Found</CardTitle>
                    <CardDescription>This session may have ended or is no longer valid.</CardDescription>
                </CardHeader>
                <CardFooter>
                    <Button onClick={() => router.replace('/student/dashboard')} className="w-full">
                        Back to Dashboard
                    </Button>
                </CardFooter>
            </Card>
        </div>
      )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 animate-fadeIn">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Confirm Attendance</CardTitle>
          <CardDescription>
            Review the session details. Your device and proximity data will be sent for validation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md border p-4">
            <p><span className="font-semibold">Class:</span> {sessionDoc.subject} ({sessionDoc.courseCode})</p>
            <p><span className="font-semibold">Faculty:</span> {sessionDoc.facultyName}</p>
            <p className="text-sm text-muted-foreground mt-2">Expires at: {sessionDoc.expiresAt.toDate().toLocaleTimeString()}</p>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
        </CardContent>
        <CardFooter>
          <Button onClick={handleConfirm} className="w-full" disabled={isLoading || isSessionLoading}>
            {isLoading ? 'Verifying...' : 'Mark My Attendance'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function ConfirmAttendancePage() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>}>
            <ConfirmAttendance />
        </Suspense>
    )
}
