'use client';
import { useState, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFirestore, useUser, setDocumentNonBlocking } from '@/firebase';
import { collection, doc, serverTimestamp, query, getDocs, where, limit } from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

// A simple placeholder since geofences are removed. We might need geofence data on Class entity in future.
const DUMMY_GEOFENCE_DATA = {
    name: 'Main Campus',
    latitude: 0,
    longitude: 0,
    radius: 1000 // a large radius
};


export default function AttendanceSetupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const classId = searchParams.get('classId');
  const subject = searchParams.get('subject');
  const courseCode = searchParams.get('courseCode');

  useEffect(() => {
    if (!classId || !subject || !courseCode) {
        alert("No class selected. Redirecting to dashboard.");
        router.push('/faculty/dashboard');
    }
  }, [classId, subject, courseCode, router]);

  const startAttendanceSession = async () => {
    if (!user || !classId || !subject || !courseCode || !firestore) {
        alert("Missing required information to start the session.");
        return;
    }

    const sessionDocRef = doc(collection(firestore, 'classSessions'));
    const newSessionId = sessionDocRef.id;

    const generationTimestamp = new Date();
    // QR Code expires in 15 minutes
    const expiryTimestamp = new Date(generationTimestamp.getTime() + 15 * 60 * 1000); 

    const sessionData = {
      sessionId: newSessionId,
      facultyId: user.uid,
      facultyName: user.displayName || 'Faculty',
      classId: classId,
      subject: subject,
      courseCode: courseCode,
      generationTimestamp: generationTimestamp.toISOString(),
      expiryTimestamp: expiryTimestamp.toISOString(),
      geofence: DUMMY_GEOFENCE_DATA, // Using dummy data as geofencing is removed
      createdAt: serverTimestamp(),
    };
    
    // Persist the session data to Firestore
    setDocumentNonBlocking(sessionDocRef, sessionData);

    // Redirect to the live session page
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
                You are about to start a new attendance session for this class.
            </p>
            <Button
                onClick={startAttendanceSession}
                className="w-full"
                size="lg"
            >
                Start Live Session
            </Button>
        </div>
      </div>
    </div>
  );
}
