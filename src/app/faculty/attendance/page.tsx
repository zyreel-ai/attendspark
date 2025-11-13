'use client';
import { useState, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFirestore, useUser, setDocumentNonBlocking } from '@/firebase';
import { collection, doc, serverTimestamp } from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useCollection } from '@/firebase/firestore/use-collection';

interface Geofence {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
}

export default function AttendanceSetupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const classId = searchParams.get('classId');
  const subject = searchParams.get('subject');
  const courseCode = searchParams.get('courseCode');

  // In a real-world scenario, the specific geofence for the class would be fetched.
  // For this demo, we assume there's one geofence to be used or we let faculty choose.
  // To simplify, we'll fetch the first available geofence and use it automatically.
  const geofencesQuery = useMemo(() => firestore ? collection(firestore, 'geofences') : null, [firestore]);
  const { data: geofences, isLoading: isGeofencesLoading } = useCollection<Geofence>(geofencesQuery);
  const defaultGeofence = useMemo(() => geofences?.[0], [geofences]);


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
    
    if (!defaultGeofence) {
        alert("No classroom location (geofence) has been configured by the admin.");
        return;
    }

    const sessionDocRef = doc(collection(firestore, 'classSessions'));
    const newSessionId = sessionDocRef.id;

    const generationTimestamp = new Date();
    // QR Code expires in 15 minutes
    const expiryTimestamp = new Date(generationTimestamp.getTime() + 15 * 60 * 1000); 

    const sessionData = {
      sessionId: newSessionId,
      type: "ATTENDSMART_QR",
      facultyId: user.uid,
      facultyName: user.displayName || 'Faculty',
      classId: classId,
      subject: subject,
      courseCode: courseCode,
      generationTimestamp: generationTimestamp.toISOString(),
      expiryTimestamp: expiryTimestamp.toISOString(),
      geofence: {
        name: defaultGeofence.name,
        latitude: defaultGeofence.latitude,
        longitude: defaultGeofence.longitude,
        radius: defaultGeofence.radius,
      },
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
                disabled={isGeofencesLoading}
                className="w-full"
                size="lg"
            >
                {isGeofencesLoading ? 'Loading Location...' : 'Start Live Session'}
            </Button>
             {!isGeofencesLoading && !defaultGeofence && (
                <p className="text-red-500 text-xs mt-4">
                    Error: No geofence location is configured. Please contact an admin.
                </p>
            )}
        </div>
      </div>
    </div>
  );
}
