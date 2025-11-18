'use client';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFirestore, setDocumentNonBlocking } from '@/firebase';
import { collection, doc, serverTimestamp } from 'firebase/firestore';
import { toast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import { v4 as uuidv4 } from 'uuid';
import { useEffect } from 'react';
import { getDeviceFingerprint } from '@/lib/device-fingerprint';

const mockUser = {
  uid: 'mock_faculty_id',
  displayName: 'Faculty Member',
};

function generateUniqueCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function generateUltrasonicToken() {
    return `ultra_${uuidv4()}`;
}

// This page now only handles the logic of creating the session
// and redirecting to the live session page.
function AttendanceProcessor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const user = mockUser;
  
  const classId = searchParams.get('classId');
  const subject = searchParams.get('subject');
  const courseCode = searchParams.get('courseCode');
  const duration = searchParams.get('duration');
  const mode = searchParams.get('mode') || 'standard';

  useEffect(() => {
    const startAttendanceSession = async () => {
        if (!user || !classId || !subject || !courseCode || !duration || !firestore) {
            toast.error("Missing required information to start the session.");
            router.push('/faculty/dashboard');
            return;
        }
        
        const sessionDocRef = doc(collection(firestore, 'classSessions'));
        const newSessionId = sessionDocRef.id;

        const generationTimestamp = new Date();
        const expiryTimestamp = new Date(generationTimestamp.getTime() + parseInt(duration, 10) * 60 * 1000); 

        const createdByDeviceFingerprint = await getDeviceFingerprint();

        const sessionData = {
          sessionId: newSessionId,
          facultyId: user.uid,
          classId: classId,
          startAt: generationTimestamp.toISOString(),
          endAt: expiryTimestamp.toISOString(),
          strictMode: mode === 'strict',
          status: 'active',
          createdByDeviceFingerprint: createdByDeviceFingerprint,
          // Legacy fields for UI compatibility until full migration
          facultyName: user.displayName || 'Faculty',
          subject: subject,
          courseCode: courseCode,
          generationTimestamp: generationTimestamp.toISOString(),
          expiryTimestamp: expiryTimestamp.toISOString(),
          createdAt: serverTimestamp(),
          uniqueCode: generateUniqueCode(),
          ultrasonicToken: generateUltrasonicToken(),
        };
        
        setDocumentNonBlocking(sessionDocRef, sessionData);

        router.push(`/faculty/attendance/session?sessionId=${newSessionId}`);
    };

    startAttendanceSession();
  }, [user, classId, subject, courseCode, duration, firestore, router, mode]);


  return (
    <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
            <LoadingSpinner />
            <p>Creating Secure Session...</p>
        </div>
    </div>
  );
}

export default function AttendanceSetupPage() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>}>
            <AttendanceProcessor />
        </Suspense>
    )
}
