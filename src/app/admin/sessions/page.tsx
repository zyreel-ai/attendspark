
'use client';
import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc, getCountFromServer, onSnapshot } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Monitor, Wifi, Users, Clock, PowerOff } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

interface ActiveSession {
    id: string;
    facultyName: string;
    subject: string;
    courseCode: string;
    expiryTimestamp: string;
}

const SessionCard = ({ session, onForceStop }: { session: ActiveSession; onForceStop: (id: string) => void }) => {
    const firestore = useFirestore();
    const [countdown, setCountdown] = useState('');
    const [attendeeCount, setAttendeeCount] = useState<number | null>(null);

    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date().getTime();
            const expiry = new Date(session.expiryTimestamp).getTime();
            const distance = expiry - now;

            if (distance < 0) {
                clearInterval(interval);
                setCountdown("Expired");
                return;
            }
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);
            setCountdown(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        }, 1000);

        return () => clearInterval(interval);
    }, [session.expiryTimestamp]);

    useEffect(() => {
        if (!firestore) return;
        const attendanceQuery = query(
            collection(firestore, 'attendance'), 
            where('sessionId', '==', session.id),
            where('status', 'in', ['accepted', 'present'])
        );

        // Listen for real-time updates
        const unsubscribe = onSnapshot(attendanceQuery, (snapshot) => {
            setAttendeeCount(snapshot.size);
        }, (error) => {
            console.error("Error fetching attendee count:", error);
            setAttendeeCount(0); // Set to 0 on error
        });

        return () => unsubscribe();
    }, [firestore, session.id]);


    return (
        <Card className="flex flex-col animate-slideUpAndFade">
            <CardHeader>
                <CardTitle>{session.subject}</CardTitle>
                <CardDescription>{session.courseCode} by {session.facultyName}</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow space-y-3">
                <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2"><Clock className="h-4 w-4" /> Time Left</span>
                    <span className="font-mono">{countdown}</span>
                </div>
                 <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2"><Users className="h-4 w-4" /> Attendees</span>
                    <div>{attendeeCount === null ? <Skeleton className="h-4 w-6 inline-block" /> : attendeeCount}</div>
                </div>
            </CardContent>
            <CardFooter className="flex gap-2">
                <Link href={`/admin/sessions/${session.id}`} className="w-full">
                    <Button variant="outline" size="sm" className="w-full">View Details</Button>
                </Link>
                <Button variant="destructive" size="sm" className="w-full" onClick={() => onForceStop(session.id)}>
                    <PowerOff className="mr-2 h-4 w-4" /> Force Stop
                </Button>
            </CardFooter>
        </Card>
    );
};

export default function SessionMonitoringPage() {
    const router = useRouter();
    const firestore = useFirestore();

    const sessionsQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'sessions'), where('status', '==', 'active'));
    }, [firestore]);

    const { data: sessions, isLoading } = useCollection<ActiveSession>(sessionsQuery);
    
    const handleForceStop = (sessionId: string) => {
        if (!firestore) return;
        if (confirm("Are you sure you want to force stop this session? This will prevent any further attendance marking.")) {
            const sessionDoc = doc(firestore, 'sessions', sessionId);
            updateDocumentNonBlocking(sessionDoc, { status: 'ended', expiryTimestamp: new Date().toISOString() });
            toast.success(`Session ${sessionId.substring(0,6)}... has been stopped.`);
        }
    };


    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Live Session Monitoring</h1>
                </div>
                
                <Card className="animate-slideUpAndFade">
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <Monitor className="h-6 w-6" />
                            <CardTitle>Active Sessions</CardTitle>
                        </div>
                        <CardDescription>
                            Oversee all active attendance sessions across the campus in real-time.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="flex items-center justify-between text-sm text-muted-foreground p-3 bg-muted/50 rounded-lg">
                            <div>Total Active Sessions:</div>
                            <div className="font-bold text-lg text-foreground">{isLoading ? <Skeleton className="h-6 w-8" /> : sessions?.length ?? 0}</div>
                         </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {isLoading && Array.from({length: 4}).map((_, i) => (
                        <Card key={i} className="animate-pulse">
                            <CardHeader><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-1/2 mt-2" /></CardHeader>
                            <CardContent className="space-y-4"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></CardContent>
                            <CardFooter><Skeleton className="h-10 w-full" /></CardFooter>
                        </Card>
                    ))}
                    {!isLoading && sessions && sessions.length === 0 && (
                        <div className="md:col-span-2 lg:col-span-3 xl:col-span-4 text-center text-muted-foreground py-16 animate-fadeIn">
                            <Wifi className="mx-auto h-12 w-12" />
                            <p className="mt-4">No active sessions right now.</p>
                        </div>
                    )}
                     {!isLoading && sessions?.map(session => (
                        <SessionCard key={session.id} session={session} onForceStop={handleForceStop}/>
                    ))}
                </div>
            </main>
        </div>
    );
}
