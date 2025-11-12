'use client';
import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import QRCode from 'qrcode.react';
import {
  useFirestore,
  useUser,
  useCollection,
  useDoc,
  addDocumentNonBlocking,
  setDocumentNonBlocking
} from '@/firebase';
import {
  collection,
  doc,
  serverTimestamp,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft } from 'lucide-react';

// This is a placeholder. In a real app, this would be fetched from a 'classes' collection.
const MOCK_CLASS_DATA: any = {
  CS101: {
    subject: 'Data Structures',
    courseCode: 'CS101',
    // In a real app, this would be the actual ID of a geofence document
    geofenceId: 'aXfV1YqZ2bC3dE4F', 
  },
};

export default function AttendanceManagementPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const classId = searchParams.get('classId');
  const firestore = useFirestore();
  const { user } = useUser();

  const [qrData, setQrData] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionSubmitted, setSessionSubmitted] = useState(false);

  // Fetch student roster for the class (placeholder, should be dynamic)
   const usersQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'), where('role', '==', 'student'));
  }, [firestore]);
  const { data: studentRoster, isLoading: isRosterLoading } = useCollection(usersQuery);


  // Fetch Geofence data
  const geofenceRef = useMemo(() => {
    if (!firestore || !classId) return null;
    const geofenceId = MOCK_CLASS_DATA[classId]?.geofenceId;
    if (!geofenceId) {
        console.error("Geofence ID is missing for this class in MOCK_CLASS_DATA.");
        return null;
    };
    return doc(firestore, 'geofences', geofenceId);
  }, [firestore, classId]);
  const { data: geofenceData, isLoading: isGeofenceLoading } = useDoc(geofenceRef);

  // Listen to attendance records for the current session
  const attendanceQuery = useMemo(() => {
    if (!firestore || !sessionId) return null;
    return query(
      collection(firestore, 'attendance'),
      where('sessionId', '==', sessionId)
    );
  }, [firestore, sessionId]);
  const { data: attendanceRecords } = useCollection(attendanceQuery);

  const presentStudentIds = useMemo(() => {
    return new Set(attendanceRecords?.map((rec) => rec.studentId));
  }, [attendanceRecords]);

  const generateQrCode = async () => {
    if (!user || !classId || !geofenceData) return;

    const classInfo = MOCK_CLASS_DATA[classId];
    const sessionDocRef = doc(collection(firestore, 'classSessions'));
    const newSessionId = sessionDocRef.id;
    setSessionId(newSessionId);

    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15); // QR code valid for 15 minutes

    const sessionData = {
      sessionId: newSessionId,
      facultyId: user.uid,
      facultyName: user.displayName || 'Faculty',
      subject: classInfo.subject,
      courseCode: classInfo.courseCode,
      latitude: geofenceData.latitude,
      longitude: geofenceData.longitude,
      radius: geofenceData.radius,
      createdAt: new Date().toISOString(),
      expiresAt: expiresAt.toISOString(),
    };

    setQrData(JSON.stringify(sessionData));
    
    // Use setDocumentNonBlocking to create the document with a specific ID
    setDocumentNonBlocking(sessionDocRef, sessionData, { merge: false });
  };

  const handleManualMark = (studentId: string, isPresent: boolean) => {
    if (!sessionId || !user) return;

    if (isPresent) {
      addDocumentNonBlocking(collection(firestore, 'attendance'), {
        studentId: studentId,
        sessionId: sessionId,
        markedAt: serverTimestamp(),
        status: 'present',
        markedBy: user.uid, // To log it was a manual mark
      });
    } else {
      // Deleting a record is complex (finding the specific doc to delete)
      // and often not desired. This is left as a placeholder.
      console.warn('Manual un-marking not implemented in this demo.');
    }
  };

  const handleSubmitAttendance = async () => {
    if (!firestore || !sessionId || !studentRoster) return;

    const batch = writeBatch(firestore);

    studentRoster.forEach((student) => {
      if (!presentStudentIds.has(student.id)) {
        const absentRecordRef = doc(collection(firestore, 'attendance'));
        batch.set(absentRecordRef, {
          studentId: student.id,
          sessionId: sessionId,
          markedAt: serverTimestamp(),
          status: 'absent',
        });
      }
    });

    try {
      await batch.commit();
      setSessionSubmitted(true);
      setQrData(null); // Hide QR code
      alert(
        'Attendance Submitted! Unmarked students have been recorded as absent.'
      );
    } catch (e) {
      console.error('Failed to submit final attendance:', e);
      alert('There was an error submitting attendance.');
    }
  };
  
  const isLoading = isGeofenceLoading || isRosterLoading;

  if (isLoading) {
    return (
       <div className="container mx-auto p-4 animate-fadeIn">
        <Skeleton className="h-8 w-1/4 mb-4" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Skeleton className="h-96 md:col-span-1" />
            <Skeleton className="h-96 md:col-span-2" />
        </div>
      </div>
    );
  }

  if (!classId || !MOCK_CLASS_DATA[classId]) {
    return <div className="p-4">Invalid class ID provided.</div>;
  }

  if (!geofenceData) {
    return (
      <div className="p-4 text-red-500">
        Error: Geofence for this class is not defined. Please contact an
        administrator.
      </div>
    );
  }

  if (sessionSubmitted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4 animate-fadeIn">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Session Complete</CardTitle>
            <CardDescription>Attendance has been submitted.</CardDescription>
          </CardHeader>
          <CardContent>
            <p>
              {presentStudentIds.size} out of {studentRoster?.length || 0}{' '}
              students were marked present.
            </p>
            <Button onClick={() => router.push('/faculty/dashboard')} className="mt-4">
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 animate-fadeIn">
       <Button variant="outline" size="sm" onClick={() => router.push('/faculty/dashboard')} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
       </Button>
      <h1 className="text-2xl font-bold mb-4">
        {MOCK_CLASS_DATA[classId].subject} - Attendance
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Live Roster</CardTitle>
              <CardDescription>
                Student status will update in real-time.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto">
              {studentRoster?.map((student) => {
                const isPresent = presentStudentIds.has(student.id);
                return (
                  <div
                    key={student.id}
                    className="flex items-center justify-between p-2 rounded-md border"
                  >
                    <span>{student.name}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          isPresent ? 'text-green-500' : 'text-red-500'
                        }`}
                      >
                        {isPresent ? 'PRESENT' : 'ABSENT'}
                      </span>
                      <Checkbox
                        id={`manual-${student.id}`}
                        checked={isPresent}
                        onCheckedChange={(checked) =>
                          handleManualMark(student.id, !!checked)
                        }
                        disabled={!sessionId || isPresent} // Disable if session not started or if already marked by QR
                        title={
                          isPresent
                            ? 'Marked by student'
                            : 'Manually mark present'
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-2">
          <Card className="text-center">
            <CardHeader>
              <CardTitle>Attendance QR Code</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center gap-4">
              {qrData ? (
                <div className="flex flex-col items-center gap-4 animate-fadeIn">
                  <QRCode value={qrData} size={256} />
                  <p className="text-muted-foreground">
                    This code will expire in 15 minutes.
                  </p>
                  <Button
                    onClick={handleSubmitAttendance}
                    variant="destructive"
                  >
                    End & Submit Attendance
                  </Button>
                </div>
              ) : (
                <Button onClick={generateQrCode} disabled={isLoading}>
                  {isLoading ? "Loading..." : "Generate QR Code to Start Session"}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
