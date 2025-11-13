'use client';
import { useState, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import QRCode from 'qrcode.react';
import {
  useFirestore,
  useUser,
  useCollection,
  setDocumentNonBlocking,
  deleteDocumentNonBlocking
} from '@/firebase';
import {
  collection,
  doc,
  serverTimestamp,
  query,
  where,
  writeBatch,
  getDocs,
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface User {
    id: string;
    name: string;
}

interface AttendanceRecord {
    id: string;
    studentId: string;
}

interface Geofence {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
}


export default function AttendanceManagementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const classId = searchParams.get('classId');
  const subject = searchParams.get('subject');
  const courseCode = searchParams.get('courseCode');

  const [qrData, setQrData] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionSubmitted, setSessionSubmitted] = useState(false);
  const [selectedGeofence, setSelectedGeofence] = useState<Geofence | null>(null);

  useEffect(() => {
    if (!classId || !subject || !courseCode) {
        alert("No class selected. Redirecting to dashboard.");
        router.push('/faculty/dashboard');
    }
  }, [classId, subject, courseCode, router]);

  const geofencesQuery = useMemo(() => firestore ? collection(firestore, 'geofences') : null, [firestore]);
  const { data: geofences, isLoading: isGeofencesLoading } = useCollection<Geofence>(geofencesQuery);

  // In a real app, you'd filter students by class enrollment. For now, we get all students.
  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'), where('role', '==', 'student'));
  }, [firestore]);
  const { data: studentRoster, isLoading: isRosterLoading } =
    useCollection<User>(usersQuery);

  const attendanceQuery = useMemo(() => {
    if (!firestore || !sessionId) return null;
    return query(
      collection(firestore, 'attendance'),
      where('sessionId', '==', sessionId)
    );
  }, [firestore, sessionId]);
  const { data: attendanceRecords } = useCollection<AttendanceRecord>(attendanceQuery);

  const presentStudentIds = useMemo(() => {
    return new Set(attendanceRecords?.map((rec) => rec.studentId));
  }, [attendanceRecords]);

  const generateQrCode = async () => {
    if (!user || !classId || !subject || !courseCode || !firestore || !selectedGeofence) {
        alert("Please select a classroom location (geofence).");
        return;
    }

    const sessionDocRef = doc(collection(firestore, 'classSessions'));
    const newSessionId = sessionDocRef.id;
    setSessionId(newSessionId);

    const generationTimestamp = new Date();
    const expiryTimestamp = new Date(generationTimestamp.getTime() + 15 * 60 * 1000); // 15 minutes validity

    const sessionData: any = {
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
        name: selectedGeofence.name,
        latitude: selectedGeofence.latitude,
        longitude: selectedGeofence.longitude,
        radius: selectedGeofence.radius,
      },
      createdAt: serverTimestamp(), // for backend usage
    };
    
    setQrData(JSON.stringify(sessionData));
    // Persist the session data to Firestore
    setDocumentNonBlocking(sessionDocRef, {
        ...sessionData,
        // remove the 'type' field before saving to firestore if not needed in the DB model
        // but keep it in the QR data for validation.
        expiresAt: expiryTimestamp, // for queries
    });
  };

  const handleManualMark = async (studentId: string, isPresent: boolean) => {
    if (!sessionId || !user || !firestore) return;
    
    if (isPresent) {
       const docRef = doc(collection(firestore, 'attendance'));
       setDocumentNonBlocking(docRef, {
        studentId: studentId,
        sessionId: sessionId,
        markedAt: serverTimestamp(),
        status: 'present',
        markedBy: user.uid, // To log it was a manual mark
      });
    } else {
        // Find the specific attendance record to delete
        const recordQuery = query(
            collection(firestore, 'attendance'),
            where('sessionId', '==', sessionId),
            where('studentId', '==', studentId)
        );
        const querySnapshot = await getDocs(recordQuery);
        querySnapshot.forEach((doc) => {
            deleteDocumentNonBlocking(doc.ref);
        });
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

  if (isRosterLoading) {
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

  if (sessionSubmitted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4 animate-fadeIn">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Session Complete</CardTitle>
            <CardDescription>Attendance has been submitted for {subject}.</CardDescription>
          </CardHeader>
          <CardContent>
            <p>
              {presentStudentIds.size} out of {studentRoster?.length || 0}{' '}
              students were marked present.
            </p>
            <Button
              onClick={() => router.push('/faculty/dashboard')}
              className="mt-4"
            >
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 animate-fadeIn">
      <Button
        variant="outline"
        size="sm"
        onClick={() => router.push('/faculty/dashboard')}
        className="mb-4"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Dashboard
      </Button>
      <h1 className="text-2xl font-bold mb-1">{subject} ({courseCode})</h1>
      <p className="text-muted-foreground mb-4">
        {qrData ? `Live Session Started` : 'Create New Attendance Session'}
      </p>
      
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
              {!studentRoster || studentRoster.length === 0 ? (
                <p className="text-muted-foreground text-center pt-4">No students in roster.</p>
              ) : studentRoster.map((student) => {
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
                          isPresent ? 'text-green-500' : 'text-gray-400'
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
                        disabled={!sessionId} 
                        title={
                          isPresent
                            ? 'Manually un-mark'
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
              <CardTitle>Attendance Session</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center gap-4 min-h-[300px]">
              {qrData ? (
                <div className="flex flex-col items-center gap-4 animate-fadeIn">
                  <QRCode value={qrData} size={256} />
                  <p className="text-muted-foreground">
                    This code will expire in 15 minutes.
                  </p>
                  <Button onClick={handleSubmitAttendance} variant="destructive">
                    End & Submit Attendance
                  </Button>
                </div>
              ) : (
                <div className="w-full max-w-sm space-y-4">
                  <Select onValueChange={(geofenceId) => {
                      const fence = geofences?.find(g => g.id === geofenceId);
                      setSelectedGeofence(fence || null);
                  }}>
                      <SelectTrigger>
                          <SelectValue placeholder="Select Classroom Location" />
                      </SelectTrigger>
                      <SelectContent>
                          {isGeofencesLoading ? <SelectItem disabled value="loading">Loading locations...</SelectItem> : 
                            geofences?.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)
                          }
                      </SelectContent>
                  </Select>
                  <Button
                    onClick={generateQrCode}
                    disabled={isRosterLoading || isGeofencesLoading || !selectedGeofence}
                    className="w-full"
                  >
                    Generate Attendance QR
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
