'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, query, where, getDocs, limit, doc } from 'firebase/firestore';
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

function ConfirmAttendance() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  const [qrData, setQrData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const data = localStorage.getItem('qrData');
    if (data) {
      try {
        const parsedData = JSON.parse(data);
        if(parsedData.sessionId && parsedData.expiryTimestamp) {
            setQrData(parsedData);
        } else {
             localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: 'Invalid QR Code content.' }));
             router.push('/student/attendance/status');
        }
      } catch {
         localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: 'Invalid QR Code data.' }));
         router.push('/student/attendance/status');
      }
    } else {
      router.push('/student/dashboard');
    }
  }, [router]);
  
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const handleConfirm = async () => {
    setIsLoading(true);
    setError(null);

    if (!qrData || !user || !firestore) {
      setError("Missing required data. Please try again.");
      setIsLoading(false);
      return;
    }
    
    const now = new Date();
    const expiresAt = new Date(qrData.expiryTimestamp);
    if (now > expiresAt) {
      localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: 'This attendance session has expired.' }));
      router.push('/student/attendance/status');
      return;
    }

    try {
      const deviceId = await getDeviceFingerprint();
      const attendanceColRef = collection(firestore, 'attendance');

      const q = query(attendanceColRef, where('sessionId', '==', qrData.sessionId), where('studentId', '==', user.uid), limit(1));
      const existingRecord = await getDocs(q);

      if (!existingRecord.empty) {
        localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: `You have already marked attendance for ${qrData.subject}.` }));
        router.push('/student/attendance/status');
        return;
      }
      
      const newRecordRef = doc(attendanceColRef);
      const attendanceRecord = {
        studentId: user.uid,
        sessionId: qrData.sessionId,
        classSession: qrData,
        markedAt: serverTimestamp(),
        status: 'present',
        deviceId: deviceId, // Include the device fingerprint
        tokenId: qrData.uniqueCode, // Using unique code as a placeholder for a real token
        facultyId: qrData.facultyId,
        classId: qrData.classId,
        timestamp: new Date().toISOString(),
      };
      
      setDocumentNonBlocking(newRecordRef, attendanceRecord);

      localStorage.setItem('attendanceStatus', JSON.stringify({ success: true, message: `Attendance Marked for ${qrData.subject}!` }));
      router.push('/student/attendance/status');

    } catch (e: any) {
      console.error("Error writing document: ", e);
      localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: e.message || 'Failed to record attendance.' }));
      router.push('/student/attendance/status');
    } finally {
        localStorage.removeItem('qrData');
    }
  };
  
  if (isUserLoading || !user || !qrData) {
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
            Please review the session details before confirming your attendance.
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
        <Suspense fallback={<LoadingSpinner />}>
            <ConfirmAttendance />
        </Suspense>
    )
}
