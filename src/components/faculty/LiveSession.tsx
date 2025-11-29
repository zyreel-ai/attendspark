
'use client';
import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode.react';
import { useFirestore, useCollection, useDoc, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, doc, query, where, writeBatch, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, CheckCircle2, XCircle, Volume2, VolumeX } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';

const ULTRASONIC_FREQUENCY = 19000; // 19kHz, in the ultrasonic range for most humans
const QR_ROTATION_INTERVAL = 5000; // 5 seconds for high security

interface PublicProfile {
    id: string;
    name: string;
    role: 'student';
    department: string;
    year: string;
    section: string;
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'accepted' | 'rejected' | 'present' | 'absent';
}

interface ClassTimetableEntry {
    department?: string;
    year?: string;
    section?: string;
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
    ultrasonicToken: string;
    createdAt: any;
    classId: string;
}

export default function LiveSession({ session }: { session: ClassSession }) {
  const router = useRouter();
  const firestore = useFirestore();
  
  const [sessionSubmitted, setSessionSubmitted] = useState(false);
  const [countdown, setCountdown] = useState('');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [qrPayload, setQrPayload] = useState('');
  const [qrProgress, setQrProgress] = useState(100);
  const [presentStudentIds, setPresentStudentIds] = useState<Set<string>>(new Set());

  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);

  const startBroadcasting = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        if (oscillatorRef.current) {
            oscillatorRef.current.stop();
        }
        const oscillator = audioContextRef.current.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(ULTRASONIC_FREQUENCY, audioContextRef.current.currentTime);
        
        oscillator.connect(audioContextRef.current.destination);
        oscillator.start();
        oscillatorRef.current = oscillator;
        setIsBroadcasting(true);
        setAudioError(null);
    } catch (e) {
        console.error("Could not start ultrasonic broadcast:", e);
        setAudioError("Your browser does not support ultrasonic audio generation. Students can still use the manual code.");
        setIsBroadcasting(false);
    }
  }, []);

  const stopBroadcasting = useCallback(() => {
    if (oscillatorRef.current) {
      oscillatorRef.current.stop();
      oscillatorRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {}); // Ignore errors on close
        audioContextRef.current = null;
    }
    setIsBroadcasting(false);
  }, []);
  
  // Start broadcasting on component mount
  useEffect(() => {
    startBroadcasting();
    return () => stopBroadcasting();
  }, [startBroadcasting, stopBroadcasting]);

  // Fetch the class details to determine which students to show in the roster
  const classDocRef = useMemoFirebase(() => {
      if (!firestore || !session.classId) return null;
      return doc(firestore, 'timetable', session.classId);
  }, [firestore, session.classId]);
  const { data: classDetails } = useDoc<ClassTimetableEntry>(classDocRef);


  const studentRosterQuery = useMemoFirebase(() => {
    if (!firestore || !classDetails || !classDetails.department || !classDetails.year || !classDetails.section) return null;
    return query(
        collection(firestore, 'public_profiles'), 
        where('role', '==', 'student'),
        where('department', '==', classDetails.department),
        where('year', '==', classDetails.year),
        where('section', '==', classDetails.section)
    );
  }, [firestore, classDetails]);
  const { data: studentRoster } = useCollection<PublicProfile>(studentRosterQuery);
  
  // Real-time listener for attendance
  useEffect(() => {
    if (!firestore || !session.sessionId) return;
    
    const q = query(collection(firestore, 'attendance'), where('sessionId', '==', session.sessionId));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const studentMap = studentRoster ? new Map(studentRoster.map(s => [s.id, s.name])) : new Map();
        
        snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
                const data = change.doc.data() as AttendanceRecord;
                if(data.status === 'accepted' || data.status === 'present') {
                    setPresentStudentIds(prevIds => {
                        if (!prevIds.has(data.studentId)) {
                             const studentName = studentMap.get(data.studentId) || 'A student';
                             toast.success(`${studentName} has marked their attendance.`);
                             return new Set(prevIds).add(data.studentId);
                        }
                        return prevIds;
                    });
                }
            }
        });

        const currentPresentIds = new Set<string>();
        snapshot.docs.forEach(doc => {
            const data = doc.data() as AttendanceRecord;
            if (data.status === 'accepted' || data.status === 'present') {
                currentPresentIds.add(data.studentId);
            }
        });
        setPresentStudentIds(currentPresentIds);
    });

    return () => unsubscribe();
  }, [firestore, session.sessionId, studentRoster]);
  
  // Real-time update for session attendee count
  useEffect(() => {
    if (!firestore || !session.sessionId) return;
    const sessionDocRef = doc(firestore, 'sessions', session.sessionId);
    updateDocumentNonBlocking(sessionDocRef, { attendeeCount: presentStudentIds.size });
  }, [presentStudentIds, firestore, session.sessionId]);


  const handleSubmitAttendance = useCallback(async () => {
    if (!firestore || !session.sessionId || !studentRoster || sessionSubmitted) return;
    
    setSessionSubmitted(true);
    stopBroadcasting();
    toast.info("Submitting final attendance...");

    const batch = writeBatch(firestore);
    const sessionRef = doc(firestore, 'sessions', session.sessionId);
    batch.update(sessionRef, { expiryTimestamp: new Date().toISOString(), status: 'ended' });
    
    const finalPresentIds = new Set(presentStudentIds);

    studentRoster.forEach((student) => {
      if (!finalPresentIds.has(student.id)) {
        const absentRecordRef = doc(collection(firestore, 'attendance'));
        batch.set(absentRecordRef, {
          id: absentRecordRef.id,
          studentId: student.id,
          sessionId: session.sessionId,
          deviceId: 'auto_system',
          classSession: {
             classId: session.classId,
             subject: session.subject,
             courseCode: session.courseCode,
             facultyId: session.facultyId,
             facultyName: session.facultyName,
             generationTimestamp: (session.createdAt as any)?.toDate ? (session.createdAt as any).toDate().toISOString() : new Date().toISOString()
          },
          timestamp: serverTimestamp(),
          status: 'rejected',
          reason: 'absent',
        });
      }
    });

    try {
      await batch.commit();
      toast.success("Attendance has been finalized.");
    } catch (e) {
      console.error('Failed to submit final attendance:', e);
      toast.error('There was an error submitting attendance.');
      setSessionSubmitted(false);
    }
  }, [firestore, session, studentRoster, presentStudentIds, sessionSubmitted, stopBroadcasting]);
  
  useEffect(() => {
      if (sessionSubmitted) return;

      const interval = setInterval(() => {
          const now = new Date().getTime();
          const expiry = new Date(session.expiryTimestamp).getTime();
          const distance = expiry - now;

          if (distance < 0) {
              clearInterval(interval);
              setCountdown("EXPIRED");
              if (!sessionSubmitted) {
                handleSubmitAttendance();
              }
              return;
          }
          const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((distance % (1000 * 60)) / 1000);
          setCountdown(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }, 1000);
      
      return () => clearInterval(interval);

  }, [session.expiryTimestamp, handleSubmitAttendance, sessionSubmitted]);

  useEffect(() => {
    const generateQrPayload = () => {
        const payload = JSON.stringify({
            sessionId: session.sessionId,
            classId: session.classId,
            subject: session.subject,
            courseCode: session.courseCode,
            facultyId: session.facultyId,
            facultyName: session.facultyName,
            expiryTimestamp: session.expiryTimestamp,
            ultrasonicToken: session.ultrasonicToken,
            rotationNonce: new Date().toISOString()
        });
        setQrPayload(payload);
        setQrProgress(100);
    }
    
    generateQrPayload();
    const qrInterval = setInterval(generateQrPayload, QR_ROTATION_INTERVAL);

    const progressInterval = setInterval(() => {
      setQrProgress(prev => (prev > 0 ? prev - (100 / (QR_ROTATION_INTERVAL / 100)) : 0));
    }, 100);

    return () => {
        clearInterval(qrInterval);
        clearInterval(progressInterval);
    }
  }, [session]);


  if (sessionSubmitted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4 animate-fadeIn">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Session Complete</CardTitle>
            <CardDescription>Attendance has been submitted for {session?.subject}.</CardDescription>
          </CardHeader>
          <CardContent>
            <p>{presentStudentIds.size} out of {studentRoster?.length || 0}{' '}students were marked present.</p>
            <Button onClick={() => router.push('/faculty/dashboard')} className="mt-4">Back to Dashboard</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <main className="container mx-auto p-4 animate-fadeIn">
      <Button variant="outline" size="sm" onClick={() => router.push('/faculty/dashboard')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Exit Session
      </Button>
      <div className="mb-4">
        <h1 className="text-2xl font-bold">{session?.subject} ({session?.courseCode})</h1>
        <CardDescription>Live Attendance Session</CardDescription>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
           <Card className="text-center">
            <CardHeader>
              <CardTitle>Scan QR Code or Enter Manual Code</CardTitle>
              <CardDescription>{countdown === "EXPIRED" ? "Session has expired." : `Session expires in ${countdown}.`}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center gap-4 min-h-[350px]">
                <div className="flex flex-col items-center gap-4 animate-fadeIn">
                  <div className="relative p-2 border-2 rounded-lg">
                    {qrPayload ? <QRCode value={qrPayload} size={256} /> : null}
                     <div className="absolute inset-0 rounded-lg overflow-hidden">
                        <Progress value={qrProgress} className="h-full w-full opacity-10" />
                     </div>
                  </div>
                   <div className="text-center mt-2">
                        <p className="text-muted-foreground">Or enter this code:</p>
                        <p className="text-4xl font-bold tracking-widest">{session.uniqueCode}</p>
                    </div>
                </div>
                 <div className="w-full pt-4">
                    {audioError ? (
                        <Alert variant="destructive">
                            <VolumeX className="h-4 w-4" />
                            <AlertTitle>Audio Error</AlertTitle>
                            <AlertDescription>{audioError}</AlertDescription>
                        </Alert>
                    ) : (
                        <div className={`flex items-center justify-center gap-2 p-3 rounded-md transition-all ${isBroadcasting ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                            {isBroadcasting ? <Volume2 className="h-5 w-5 animate-pulse" /> : <VolumeX className="h-5 w-5" />}
                            <span className="font-medium text-sm">{isBroadcasting ? `Broadcasting Ultrasonic Signal (${ULTRASONIC_FREQUENCY / 1000}kHz)` : 'Audio Broadcast Off'}</span>
                        </div>
                    )}
                </div>
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Live Roster</CardTitle>
              <CardDescription>{presentStudentIds.size} / {studentRoster?.length || 0} Present</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Student Name</TableHead><TableHead className="text-right">Status</TableHead></TableRow></TableHeader>
                <TableBody>
                {!studentRoster || studentRoster.length === 0 ? (
                    <TableRow><TableCell colSpan={2} className="text-center text-muted-foreground">No students in roster.</TableCell></TableRow>
                ) : studentRoster.map((student) => (
                    <TableRow key={student.id}>
                        <TableCell>{student.name}</TableCell>
                        <TableCell className="text-right">{presentStudentIds.has(student.id) ? <CheckCircle2 className="h-5 w-5 text-green-500 inline" /> : <XCircle className="h-5 w-5 text-gray-400 inline" />}</TableCell>
                    </TableRow>
                ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
           <Button onClick={handleSubmitAttendance} variant="destructive" className="w-full mt-4" disabled={sessionSubmitted}>
            End & Submit Final Attendance
          </Button>
        </div>
      </div>
    </main>
  );
}
