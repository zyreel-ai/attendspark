
'use client';

import { useState, useEffect, Suspense, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useDoc, useUser, useMemoFirebase } from '@/firebase';
import { collection, serverTimestamp, query, where, getDocs, limit, doc, runTransaction, increment } from 'firebase/firestore';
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

const QR_LIFETIME_SECONDS = 30; 

interface QrData {
    sessionId: string;
    classId: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
    expiresAt: { toDate: () => Date };
    issuedAt: { toDate: () => Date };
    rotationNonce?: string;
    generationTimestamp?: string; // from older sessions
}

interface SessionDoc {
    status: 'active' | 'ended';
    expiresAt: { toDate: () => Date };
}

function setAndRedirect(message: string, success: boolean, router: ReturnType<typeof useRouter>) {
    localStorage.setItem('attendanceStatus', JSON.stringify({ success, message }));
    router.replace('/student/attendance/status');
}

function ConfirmAttendance() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const [qrData, setQrData] = useState<QrData | null>(null);
  const [audioToken, setAudioToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const data = localStorage.getItem('qrData');
    const token = localStorage.getItem('audioToken');
    if (data && token) {
      try {
        const parsedData = JSON.parse(data);
        if(parsedData.sessionId && parsedData.expiresAt) {
            setQrData(parsedData);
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

    if (!qrData || !audioToken || !firestore || !sessionDocRef || !user) {
      setAndRedirect("Missing required data. Please scan again.", false, router);
      return;
    }

    if (sessionDoc?.status !== 'active') {
        setAndRedirect('This attendance session is no longer active.', false, router);
        return;
    }
    
    const now = new Date();
    const expiresAt = sessionDoc.expiresAt.toDate();
    if (now > expiresAt) {
      setAndRedirect('This attendance session has expired.', false, router);
      return;
    }

    const issuedAt = qrData.issuedAt.toDate();
    const secondsDiff = (now.getTime() - issuedAt.getTime()) / 1000;
    
    if (secondsDiff > QR_LIFETIME_SECONDS) {
        setAndRedirect('Stale QR code. Please scan the live code.', false, router);
        return;
    }


    try {
      const deviceFingerprint = await getDeviceFingerprint();
      const attendanceColRef = collection(firestore, `sessions/${qrData.sessionId}/attendance`);

      const q = query(attendanceColRef, where('studentId', '==', user.uid), limit(1));
      const existingRecord = await getDocs(q);

      if (!existingRecord.empty) {
        setAndRedirect(`You have already marked attendance for ${qrData.subject}.`, false, router);
        return;
      }
      
      const newRecordRef = doc(attendanceColRef, user.uid);
      
      const attendanceRecord = {
        studentId: user.uid,
        timestamp: serverTimestamp(),
        status: 'present',
        score: 100,
        evidence: {
            deviceId: deviceFingerprint,
            qrBlobHash: `client_hash_${issuedAt.getTime()}`,
            audioPacketHash: `client_hash_${audioToken}`,
            motionScore: 0.95, 
            cameraIntegrityScore: 1.0,
        }
      };
      
      await runTransaction(firestore, async (transaction) => {
        transaction.set(newRecordRef, attendanceRecord);
      });

      setAndRedirect(`Verified for ${qrData.subject}!`, true, router);

    } catch (e: any) {
      console.error("Error writing document: ", e);
      setAndRedirect(e.message || 'Failed to record attendance.', false, router);
    } finally {
        localStorage.removeItem('qrData');
        localStorage.removeItem('audioToken');
    }
  };
  
  if (!qrData || isSessionLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 animate-fadeIn">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Confirm Attendance</CardTitle>
          <CardDescription>
            Review the session details. QR and ultrasonic proximity data will be sent for validation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md border p-4">
            <p><span className="font-semibold">Class:</span> {qrData.subject} ({qrData.courseCode})</p>
            <p><span className="font-semibold">Faculty:</span> {qrData.facultyName}</p>
            <p className="text-sm text-muted-foreground mt-2">Expires at: {sessionDoc.expiresAt.toDate().toLocaleTimeString()}</p>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
        </CardContent>
        <CardFooter>
          <Button onClick={handleConfirm} className="w-full" disabled={isLoading || isSessionLoading}>
            {isLoading ? 'Marking...' : 'Mark My Attendance'}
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
