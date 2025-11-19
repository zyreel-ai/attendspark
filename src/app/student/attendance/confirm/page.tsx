
'use client';

import { useState, useEffect, Suspense, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useDoc, updateDocumentNonBlocking } from '@/firebase';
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


const mockUser = {
  uid: 'mock_student_id',
};

const QR_LIFETIME_SECONDS = 5; // Allow a 5-second window for the QR code

interface QrData {
    sessionId: string;
    classId: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
    expiryTimestamp: string;
    rotationNonce?: string;
    generationTimestamp: string;
}

interface SessionDoc {
    status: 'active' | 'ended';
}

function ConfirmAttendance() {
  const router = useRouter();
  const firestore = useFirestore();
  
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
        if(parsedData.sessionId && parsedData.expiryTimestamp) {
            setQrData(parsedData);
            setAudioToken(token);
        } else {
             localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: 'Invalid QR Code content.' }));
             router.push('/student/attendance/status');
        }
      } catch {
         localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: 'Invalid QR Code data.' }));
         router.push('/student/attendance/status');
      }
    } else {
      // If data is missing, it's not a valid confirmation attempt.
      router.push('/student/attendance');
    }
  }, [router]);
  
  const sessionDocRef = useMemo(() => {
      if (!firestore || !qrData) return null;
      return doc(firestore, 'sessions', qrData.sessionId);
  }, [firestore, qrData]);

  const { data: sessionDoc, isLoading: isSessionLoading } = useDoc<SessionDoc>(sessionDocRef);

  const handleConfirm = async () => {
    setIsLoading(true);
    setError(null);

    if (!qrData || !audioToken || !firestore || !sessionDocRef) {
      setError("Missing required data. Please scan the QR code again.");
      setIsLoading(false);
      return;
    }

    if (!sessionDoc) {
        toast.error("Session not found or has expired.");
        setIsLoading(false);
        router.push('/student/attendance/status');
        return;
    }
    
    // --- Validation Checks ---
    const now = new Date();

    // 0. Session Status Check
    if (sessionDoc.status !== 'active') {
        localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: 'This attendance session is no longer active.' }));
        router.push('/student/attendance/status');
        return;
    }

    // 1. Session Expiry Check
    const expiresAt = new Date(qrData.expiryTimestamp);
    if (now > expiresAt) {
      localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: 'This attendance session has expired.' }));
      router.push('/student/attendance/status');
      return;
    }

    // 2. QR Code Freshness Check
    if (qrData.rotationNonce) {
        const qrTimestamp = new Date(qrData.rotationNonce);
        const secondsDiff = (now.getTime() - qrTimestamp.getTime()) / 1000;
        if (secondsDiff > QR_LIFETIME_SECONDS) {
            localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: 'Stale QR code. Please scan the live code.' }));
            router.push('/student/attendance/status');
            return;
        }
    }

    try {
      const deviceFingerprint = await getDeviceFingerprint();
      const attendanceColRef = collection(firestore, 'attendance');

      // 3. Duplicate Check
      const q = query(attendanceColRef, where('sessionId', '==', qrData.sessionId), where('studentId', '==', mockUser.uid), limit(1));
      const existingRecord = await getDocs(q);

      if (!existingRecord.empty) {
        localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: `You have already marked attendance for ${qrData.subject}.` }));
        router.push('/student/attendance/status');
        return;
      }
      
      const newRecordRef = doc(attendanceColRef);
      
      const attendanceRecord = {
        id: newRecordRef.id,
        sessionId: qrData.sessionId,
        studentId: mockUser.uid,
        deviceId: deviceFingerprint,
        timestamp: serverTimestamp(),
        status: 'accepted',
        reason: null,
        qrBlobHash: `client_hash_${qrData.rotationNonce}`,
        audioPacketHash: `client_hash_${audioToken}`,
        motionScore: 0.95, 
        cameraIntegrityScore: 1.0,
        classSession: {
          classId: qrData.classId,
          subject: qrData.subject,
          courseCode: qrData.courseCode,
          facultyId: qrData.facultyId,
          facultyName: qrData.facultyName,
          generationTimestamp: qrData.generationTimestamp
        }
      };
      
      // Use a transaction to update both documents atomically
      await runTransaction(firestore, async (transaction) => {
        // 1. Write the new attendance record
        transaction.set(newRecordRef, attendanceRecord);
        // 2. Increment the attendee count on the session document
        transaction.update(sessionDocRef, { attendeeCount: increment(1) });
      });

      localStorage.setItem('attendanceStatus', JSON.stringify({ success: true, message: `Verified for ${qrData.subject}!` }));
      router.push('/student/attendance/status');

    } catch (e: any) {
      console.error("Error writing document: ", e);
      localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: e.message || 'Failed to record attendance.' }));
      router.push('/student/attendance/status');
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
            <p className="text-sm text-muted-foreground mt-2">Expires at: {new Date(qrData.expiryTimestamp).toLocaleTimeString()}</p>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
        </CardContent>
        <CardFooter>
          <Button onClick={handleConfirm} className="w-full" disabled={isLoading}>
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
