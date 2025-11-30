
'use client';
import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, useDoc, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, doc, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, CheckCircle2, XCircle, Loader2, Mic } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getFunctions, httpsCallable } from 'firebase/functions';
import QRCode from 'qrcode.react';
import { UltrasonicTransmitter } from '@/lib/ultrasonic';
import { Badge } from '../ui/badge';

interface PublicProfile {
    id: string;
    name: string;
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'accepted' | 'rejected' | 'present' | 'absent' | 'pending';
    timestamp?: { toMillis: () => number };
}

interface ClassSession {
    id: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
    scheduleId: string; // The timetable ID
    status: 'active' | 'ended';
    codeText?: string;
    expiresAt?: { toMillis: () => number };
    sig?: string; // Signature from the server
    mode?: "qr-only" | "qr+ultrasonic" | "ultrasonic-only";
}

export default function LiveSession({ session: initialSession }: { session: ClassSession }) {
  const router = useRouter();
  const firestore = useFirestore();
  const functions = getFunctions();
  
  const [liveSessionData, setLiveSessionData] = useState<ClassSession>(initialSession);
  const [qrCodeValue, setQrCodeValue] = useState<string>('');
  const [ttl, setTtl] = useState(0);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const transmitterRef = useRef<UltrasonicTransmitter | null>(null);

  // Real-time listener for the session document itself
  useEffect(() => {
    if (!initialSession?.id || !firestore) return;

    const sessionRef = doc(firestore, "sessions", initialSession.id);
    const unsubSession = onSnapshot(sessionRef, snap => {
        if (snap.exists()) {
            const data = snap.data() as ClassSession;
            setLiveSessionData(data);
            const exp = data.expiresAt?.toMillis() || 0;
            setTtl(Math.max(0, Math.round((exp - Date.now()) / 1000)));

             if (data.id && data.sig && data.expiresAt && data.codeText) {
                setQrCodeValue(JSON.stringify({
                    sessionId: data.id,
                    codeText: data.codeText,
                    expiresAt: new Date(data.expiresAt.toMillis()).toISOString(),
                    sig: data.sig,
                }));

                // Start or update ultrasonic transmission if mode requires it
                if(data.mode !== 'qr-only' && data.codeText) {
                    if (!transmitterRef.current) {
                        transmitterRef.current = new UltrasonicTransmitter();
                    }
                    transmitterRef.current.startContinuousTransmission(data.codeText);
                }
            }

             if (data.status === 'ended') {
                toast.info("Session Ended", { description: "This session has been closed."});
                router.replace('/faculty/dashboard');
            }
        } else {
             setError("Session document was deleted.");
        }
    }, (err) => {
        console.error("Error listening to session:", err);
        setError("Connection to session lost.");
    });
    
    // Real-time listener for the attendance sub-collection
    const attCol = collection(firestore, "sessions", initialSession.id, "attendance");
    const q = query(attCol, orderBy("timestamp", "asc"));
    const unsubAtt = onSnapshot(q, snap => {
      const arr: AttendanceRecord[] = [];
      snap.forEach(d => arr.push({ id: d.id, studentId: d.id, ...d.data() } as AttendanceRecord));
      setAttendance(arr);
    });

    return () => { 
        unsubSession(); 
        unsubAtt();
        transmitterRef.current?.stopTransmission();
    };
  }, [initialSession?.id, firestore, router]);
  
  // Countdown timer effect
  useEffect(() => {
    const timer = setInterval(() => {
        setTtl(s => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleEndSession = async () => {
    if (!liveSessionData?.id) return;
    if (!confirm("Are you sure you want to end this session? No more attendance can be marked.")) return;
    setIsLoading(true);
    toast.info("Ending session...");
    try {
        const endSession = httpsCallable(functions, "endSession");
        await endSession({ sessionId: liveSessionData.id });
        toast.success("Session has been ended.");
        router.push('/faculty/dashboard');
    } catch(e: any) {
        toast.error(`Failed to end session: ${e.message}`);
        console.error(e);
        setIsLoading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!liveSessionData?.id) return;
    setIsLoading(true);
    toast.info("Regenerating QR code...");
    try {
        const regen = httpsCallable(functions, "regenerateCode");
        // The onSnapshot listener will automatically pick up the changes.
        await regen({ sessionId: liveSessionData.id });
        toast.success("Code has been regenerated.");
    } catch (e: any) {
        console.error(e);
        toast.error(`Failed to regenerate: ${e.message}`);
    } finally {
        setIsLoading(false);
    }
  }

  const studentIds = useMemo(() => attendance.map(a => a.studentId), [attendance]);
  const userProfilesQuery = useMemoFirebase(() => {
    if (!firestore || studentIds.length === 0) return null;
    return query(collection(firestore, 'public_profiles'), where('__name__', 'in', studentIds.slice(0,30)));
  }, [firestore, studentIds]);
  const { data: userProfiles } = useCollection<PublicProfile>(userProfilesQuery);
  
  const userNameMap = useMemo(() => {
    if (!userProfiles) return new Map();
    return new Map(userProfiles.map(p => [p.id, p.name]));
  }, [userProfiles]);

  const isUltrasonicActive = liveSessionData?.mode !== 'qr-only';

  if (error) {
     return (
        <div className="flex min-h-screen flex-col items-center justify-center p-4">
            <Alert variant="destructive">
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
            <Button onClick={() => router.push('/faculty/dashboard')} className="mt-4">Back to Dashboard</Button>
        </div>
     )
  }

  if (!liveSessionData) {
      return (
          <div className="flex min-h-screen items-center justify-center">
              <Loader2 className="h-10 w-10 animate-spin"/>
          </div>
      )
  }
  
  return (
    <main className="container mx-auto p-4 animate-fadeIn pb-20">
      <Button variant="outline" size="sm" onClick={() => router.push('/faculty/dashboard')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Exit Session
      </Button>
      <div className="mb-4">
        <h1 className="text-2xl font-bold">{liveSessionData.subject} ({liveSessionData.courseCode})</h1>
        <div className="flex items-center gap-2">
            <CardDescription>Live Attendance Session</CardDescription>
            {isUltrasonicActive && (
                <Badge variant="secondary" className="animate-pulse">
                    <Mic className="h-3 w-3 mr-1.5" />
                    Ultrasonic Active
                </Badge>
            )}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
           <Card className="text-center">
            <CardHeader>
              <CardTitle>Scan QR Code or Enter Manual Code</CardTitle>
              <CardDescription>{ttl > 0 ? `Session expires in ${Math.floor(ttl/60)}m ${ttl%60}s.` : "Session has expired."}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center gap-4 min-h-[350px]">
                {(isLoading && !qrCodeValue) || !liveSessionData.codeText ? (
                    <Loader2 className="h-12 w-12 animate-spin text-muted-foreground"/>
                ) : (
                    <div className="flex flex-col items-center gap-4 animate-fadeIn">
                        <div className="relative p-2 border-2 rounded-lg bg-white">
                            {qrCodeValue ? <QRCode value={qrCodeValue} size={256} /> : <div className="h-[256px] w-[256px] bg-gray-200 animate-pulse" />}
                        </div>
                        <div className="text-center mt-2">
                            <p className="text-muted-foreground">Or enter this code:</p>
                            <p className="text-4xl font-bold tracking-widest">{liveSessionData.codeText}</p>
                        </div>
                    </div>
                )}
            </CardContent>
            <CardContent className="flex gap-2 justify-center">
                 <Button onClick={handleRegenerate} disabled={isLoading || ttl === 0}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                    Regenerate Code
                </Button>
                 <Button onClick={handleEndSession} variant="destructive" className="w-fit" disabled={isLoading}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                    End Session
                </Button>
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Live Roster</CardTitle>
              <CardDescription>{attendance.length} Student(s) Marked</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Student Name</TableHead><TableHead className="text-right">Status</TableHead></TableRow></TableHeader>
                <TableBody>
                {attendance.length === 0 ? (
                    <TableRow><TableCell colSpan={2} className="text-center text-muted-foreground h-24">No attendance yet.</TableCell></TableRow>
                ) : attendance.map((att) => (
                    <TableRow key={att.id}>
                        <TableCell>{userNameMap.get(att.studentId) || att.studentId.substring(0,8)}</TableCell>
                        <TableCell className="text-right">{att.status === 'present' || att.status === 'accepted' ? <CheckCircle2 className="h-5 w-5 text-green-500 inline" /> : <XCircle className="h-5 w-5 text-gray-400 inline" />}</TableCell>
                    </TableRow>
                ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
