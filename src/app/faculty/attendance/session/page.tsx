'use client';
import { useState, useMemo, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import QRCode from 'qrcode.react';
import {
  useFirestore,
  useCollection,
  useDoc,
  updateDocumentNonBlocking,
} from '@/firebase';
import {
  collection,
  doc,
  query,
  where,
  writeBatch,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import { Skeleton as PageSkeleton } from '@/components/ui/skeleton';


interface User {
    id: string;
    name: string;
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    classSession: {
        subject: string;
        courseCode: string;
    }
}

interface ClassSession {
    id: string;
    sessionId: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
    expiryTimestamp: string;
    uniqueCode: string;
    createdAt: any;
}

function PageLoadingSkeleton() {
    return (
        <div className="flex min-h-screen items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <PageSkeleton className="h-10 w-10 rounded-full animate-spin" />
                <p>Loading Session...</p>
            </div>
        </div>
    )
}

function LiveSessionPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  
  const sessionId = searchParams.get('sessionId');

  const [sessionSubmitted, setSessionSubmitted] = useState(false);
  const [countdown, setCountdown] = useState('');

  const sessionDocRef = useMemo(() => {
      if (!firestore || !sessionId) return null;
      return doc(firestore, 'classSessions', sessionId);
  }, [firestore, sessionId]);
  const { data: session, isLoading: isSessionLoading } = useDoc<ClassSession>(sessionDocRef);

  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'), where('role', '==', 'student'));
  }, [firestore]);
  const { data: studentRoster, isLoading: isRosterLoading } = useCollection<User>(usersQuery);

  const attendanceQuery = useMemo(() => {
    if (!firestore || !sessionId) return null;
    return query(collection(firestore, 'attendance'), where('sessionId', '==', sessionId));
  }, [firestore, sessionId]);
  const { data: attendanceRecords } = useCollection<AttendanceRecord>(attendanceQuery);

  const presentStudentIds = useMemo(() => {
    return new Set(attendanceRecords?.map((rec) => rec.studentId));
  }, [attendanceRecords]);
  
  // Real-time notifications for new attendees
  useEffect(() => {
      if (!firestore || !sessionId || !studentRoster) return;
      const q = query(collection(firestore, 'attendance'), where('sessionId', '==', sessionId), where('status', '==', 'present'));

      const studentMap = new Map(studentRoster?.map(s => [s.id, s.name]));

      const unsubscribe = onSnapshot(q, (snapshot) => {
          snapshot.docChanges().forEach((change) => {
              if (change.type === "added") {
                  const studentId = change.doc.data().studentId;
                  const studentName = studentMap.get(studentId);
                  if (studentName && !change.doc.metadata.hasPendingWrites) {
                      toast.success(`${studentName} has marked their attendance.`);
                  }
              }
          });
      });

      return () => unsubscribe();
  }, [firestore, sessionId, studentRoster]);

  const handleSubmitAttendance = useCallback(async () => {
    if (!firestore || !sessionId || !studentRoster || !session || sessionSubmitted) return;
    
    setSessionSubmitted(true);
    toast.info("Submitting final attendance...");

    const batch = writeBatch(firestore);
    
    const sessionRef = doc(firestore, 'classSessions', sessionId);
    batch.update(sessionRef, { expiryTimestamp: new Date().toISOString() });

    // Use the complete session data from the loaded 'session' state
    const completeSessionData = session;

    studentRoster.forEach((student) => {
      if (!presentStudentIds.has(student.id)) {
        const absentRecordRef = doc(collection(firestore, 'attendance'));
        batch.set(absentRecordRef, {
          studentId: student.id,
          sessionId: sessionId,
          classSession: completeSessionData,
          markedAt: serverTimestamp(),
          status: 'absent',
          markedBy: 'auto_system'
        });
      }
    });

    try {
      await batch.commit();
      toast.success("Attendance has been finalized and submitted.");
    } catch (e) {
      console.error('Failed to submit final attendance:', e);
      toast.error('There was an error submitting attendance. Please try again.');
      setSessionSubmitted(false); // Allow retry
    }
  }, [firestore, sessionId, studentRoster, presentStudentIds, session, sessionSubmitted]);
  
  useEffect(() => {
      if (!session || sessionSubmitted) return;

      const interval = setInterval(() => {
          const now = new Date().getTime();
          const expiry = new Date(session.expiryTimestamp).getTime();
          const distance = expiry - now;

          if (distance < 0) {
              clearInterval(interval);
              setCountdown("EXPIRED");
              if(!sessionSubmitted) {
                handleSubmitAttendance();
              }
              return;
          }

          const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((distance % (1000 * 60)) / 1000);
          
          setCountdown(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }, 1000);
      
      return () => clearInterval(interval);

  }, [session, handleSubmitAttendance, sessionSubmitted]);


  if (isSessionLoading || isRosterLoading) {
    return <PageLoadingSkeleton />;
  }
  
  if (!session && !isSessionLoading) {
       return (
        <div className="flex min-h-screen flex-col items-center justify-center p-4">
            <p>Session not found or has expired.</p>
            <Button onClick={() => router.push('/faculty/dashboard')} className="mt-4">
                Return to Dashboard
            </Button>
        </div>
       )
  }

  if (sessionSubmitted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4 animate-fadeIn">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Session Complete</CardTitle>
            <CardDescription>Attendance has been submitted for {session?.subject}. Please contact an admin if you need to make changes.</CardDescription>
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
  
  const qrDataString = session ? JSON.stringify(session) : null;

  return (
    <div className="container mx-auto p-4 animate-fadeIn">
      <Button
        variant="outline"
        size="sm"
        onClick={() => router.push('/faculty/dashboard')}
        className="mb-4"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Exit Session
      </Button>
      <h1 className="text-2xl font-bold mb-1">{session?.subject} ({session?.courseCode})</h1>
      <p className="text-muted-foreground mb-4">
        Live Attendance Session
      </p>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
           <Card className="text-center">
            <CardHeader>
              <CardTitle>Scan QR Code or Enter Manual Code</CardTitle>
              <CardDescription>{countdown === "EXPIRED" ? "Session has expired. Please contact your administrator." : `The code will expire in ${countdown}.`}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center gap-6 min-h-[300px]">
              {qrDataString && session ? (
                <div className="flex flex-col items-center gap-4 animate-fadeIn">
                  <QRCode value={qrDataString} size={256} />
                   <div className="text-center mt-4">
                        <p className="text-muted-foreground">Or enter this code:</p>
                        <p className="text-4xl font-bold tracking-widest">{session.uniqueCode}</p>
                    </div>
                </div>
              ) : (
                <Skeleton className="h-64 w-64" />
              )}
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Live Roster</CardTitle>
              <CardDescription>
                {presentStudentIds.size} / {studentRoster?.length || 0} Present
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Student Name</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                {!studentRoster || studentRoster.length === 0 ? (
                    <TableRow><TableCell colSpan={2} className="text-center text-muted-foreground">No students in roster.</TableCell></TableRow>
                ) : studentRoster.map((student) => {
                    const isPresent = presentStudentIds.has(student.id);
                    return (
                    <TableRow key={student.id}>
                        <TableCell>{student.name}</TableCell>
                        <TableCell className="text-right">
                        {isPresent ? 
                            <CheckCircle2 className="h-5 w-5 text-green-500 inline" /> : 
                            <XCircle className="h-5 w-5 text-gray-400 inline" />}
                        </TableCell>
                    </TableRow>
                    );
                })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
           <Button onClick={handleSubmitAttendance} variant="destructive" className="w-full mt-4" disabled={sessionSubmitted}>
            End & Submit Final Attendance
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function LiveSessionSuspenseWrapper() {
    return (
        <Suspense fallback={<PageLoadingSkeleton />}>
            <LiveSessionPage />
        </Suspense>
    )
}
