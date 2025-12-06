
'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowRight, MessageSquare, CheckSquare, Users, Percent, ShieldAlert, Megaphone, UserCheck } from 'lucide-react';
import WelcomeCard from '@/components/WelcomeCard';
import { collection, query, where, orderBy, limit, onSnapshot, collectionGroup } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useEffect, useState, useMemo } from 'react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"


interface ActiveSession {
    id: string;
    subject: string;
    courseCode: string;
    facultyName: string;
}
interface ProxyAlert {
    id: string;
    reason: string;
    studentId: string;
    sessionInfo?: {
        subject: string;
        courseCode: string;
    };
    timestamp: {
        toDate: () => Date;
    };
}
interface Room {
    id: string;
    name: string;
    type: 'direct' | 'group' | 'department' | 'role_broadcast' | 'system';
    lastMessage: string;
    lastMessageAt?: { toDate: () => Date };
    unreadCount?: number;
}
interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
}


function RealtimeAttendeeCount({ sessionId }: { sessionId: string }) {
    const [count, setCount] = useState(0);
    const firestore = useFirestore();

    useEffect(() => {
        if (!firestore) return;
        const attRef = collection(firestore, `sessions/${sessionId}/attendance`);
        const unsubscribe = onSnapshot(attRef, (snapshot) => {
            setCount(snapshot.size);
        });
        return () => unsubscribe();
    }, [firestore, sessionId]);

    return <>{count}</>;
}


export default function PrincipalDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const { data: activeSessions, isLoading: isSessionsLoading } = useCollection<ActiveSession>(useMemoFirebase(() => firestore ? query(collection(firestore, 'sessions'), where('status', '==', 'active')) : null, [firestore]));
  const { data: proxyAlerts, isLoading: isAlertsLoading } = useCollection<ProxyAlert>(useMemoFirebase(() => firestore ? query(collection(firestore, 'Proxy_Alerts'), where('status', '==', 'pending'), where('level', '==', 'Critical'), orderBy('timestamp', 'desc'), limit(3)) : null, [firestore]));
  
  const { data: recentMessages, isLoading: areMessagesLoading, error: messagesError } = useCollection<Room>(useMemoFirebase(() => firestore ? query(collection(firestore, 'rooms'), orderBy('lastMessageAt', 'desc'), limit(5)) : null, [firestore]));

  // For overall stats
  const { data: allStudents } = useCollection(useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'student')) : null, [firestore]));
  const { data: allAttendance, isLoading: isAttendanceLoading } = useCollection<AttendanceRecord>(useMemoFirebase(() => firestore ? collectionGroup(firestore, 'attendance') : null, [firestore]));


  const isLoading = isSessionsLoading || isAlertsLoading || areMessagesLoading || isAttendanceLoading;
  
  const overallAttendance = useMemo(() => {
    if (!allAttendance || allAttendance.length === 0) return 0;
    const isPresentStatus = (status: string) => status === 'present' || status === 'accepted';
    const isCountableStatus = (status: string) => isPresentStatus(status) || status === 'absent' || status === 'rejected' || status === 'pending';
    
    const countableRecords = allAttendance.filter(r => isCountableStatus(r.status));
    if(countableRecords.length === 0) return 0;
    const presentCount = countableRecords.filter(r => isPresentStatus(r.status)).length;
    return Math.round((presentCount / countableRecords.length) * 100);
  }, [allAttendance]);

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fadeIn">
        <div className="flex flex-col gap-6">
            <WelcomeCard userName={user?.displayName} userRole='admin' />

            <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                <CardHeader>
                    <CardTitle>Institution Snapshot</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Live Attendance</CardTitle><Percent className="h-4 w-4 text-muted-foreground" /></CardHeader>
                        <CardContent>{isAttendanceLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{overallAttendance}%</div>}</CardContent>
                    </Card>
                     <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Active Proxy Alerts</CardTitle><ShieldAlert className="h-4 w-4 text-muted-foreground" /></CardHeader>
                        <CardContent>{isAlertsLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold">{proxyAlerts?.length ?? 0}</div>}</CardContent>
                    </Card>
                     <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Faculty Engagement</CardTitle><UserCheck className="h-4 w-4 text-muted-foreground" /></CardHeader>
                        <CardContent>{isSessionsLoading ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">{activeSessions?.length ?? 0} Live Classes</div>}</CardContent>
                    </Card>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                         <div>
                            <CardTitle>Ongoing Classes</CardTitle>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => router.push('/principal/sessions')}>View All Sessions</Button>
                    </CardHeader>
                    <CardContent>
                        {isSessionsLoading ? <Skeleton className="h-40 w-full"/> : (
                             activeSessions && activeSessions.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Class</TableHead>
                                            <TableHead>Attendees</TableHead>
                                            <TableHead className="text-right">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {activeSessions.slice(0, 3).map((session: any) => (
                                            <TableRow key={session.id}>
                                                <TableCell>
                                                    <div className="font-medium">{session.subject}</div>
                                                    <div className="text-sm text-muted-foreground">{session.facultyName}</div>
                                                </TableCell>
                                                 <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Users className="h-4 w-4 text-muted-foreground"/>
                                                        <RealtimeAttendeeCount sessionId={session.id} />
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Link href={`/principal/sessions/${session.id}`}>
                                                        <Button variant="ghost" size="sm">
                                                            Monitor <ArrowRight className="h-4 w-4 ml-2"/>
                                                        </Button>
                                                    </Link>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                             ) : (
                                <div className="text-center text-muted-foreground py-10">No active sessions right now.</div>
                             )
                        )}
                    </CardContent>
                </Card>

                 <Card className="animate-slideUpAndFade" style={{animationDelay: '300ms'}}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <div>
                            <CardTitle>Recent Communications</CardTitle>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => router.push('/principal/chat')}>View All Messages</Button>
                    </CardHeader>
                    <CardContent>
                         {areMessagesLoading ? <Skeleton className="h-40 w-full"/> : (
                             messagesError ? <div className="text-center text-muted-foreground py-10">You do not have permission to view all rooms.</div> : 
                             recentMessages && recentMessages.length > 0 ? (
                                <div className="space-y-3">
                                {recentMessages.map((msg: any) => (
                                    <div key={msg.id} className="flex items-center justify-between p-2 rounded-md transition-colors hover:bg-muted/50">
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <MessageSquare className="h-5 w-5 text-muted-foreground" />
                                            <div>
                                                <p className="text-sm font-medium truncate">{msg.name}</p>
                                                <p className="text-xs text-muted-foreground truncate max-w-[200px]">{msg.lastMessage}</p>
                                            </div>
                                        </div>
                                        <span className="text-xs text-muted-foreground flex-shrink-0">{msg.lastMessageAt?.toDate().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</span>
                                    </div>
                                ))}
                                </div>
                             ) : (
                                <div className="text-center text-muted-foreground py-10">No recent messages.</div>
                             )
                         )}
                    </CardContent>
                </Card>

                 <Card className="xl:col-span-2 animate-slideUpAndFade" style={{animationDelay: '400ms'}}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <CardTitle>High-Priority Alerts</CardTitle>
                        <Button variant="secondary" size="sm" onClick={() => router.push('/principal/proxy-alerts')}>View All Alerts</Button>
                    </CardHeader>
                     <CardContent>
                          {isAlertsLoading ? <Skeleton className="h-24 w-full"/> : (
                             proxyAlerts && proxyAlerts.length > 0 ? (
                                <div className="space-y-3">
                                    {proxyAlerts.map(alert => (
                                         <Alert key={alert.id} variant="destructive">
                                            <ShieldAlert className="h-4 w-4" />
                                            <AlertTitle>{alert.reason}</AlertTitle>
                                            <AlertDescription>
                                                For student {alert.studentId.substring(0,8)}... during {alert.sessionInfo?.subject || 'a recent class'} at {alert.timestamp.toDate().toLocaleTimeString()}.
                                                <Link href={`/principal/proxy-alerts`} className="font-bold ml-2 hover:underline">Review Now</Link>
                                            </AlertDescription>
                                        </Alert>
                                    ))}
                                </div>
                             ) : (
                                 <div className="text-center text-muted-foreground py-10">No critical alerts right now.</div>
                             )
                          )}
                     </CardContent>
                 </Card>

                  <Card className="xl:col-span-2 animate-slideUpAndFade" style={{animationDelay: '500ms'}}>
                    <CardHeader>
                        <CardTitle>Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        <Button onClick={() => router.push('/principal/chat')}><Megaphone className="mr-2 h-4 w-4"/> Send Notice</Button>
                        <Button variant="outline" onClick={() => router.push('/principal/chat')}><MessageSquare className="mr-2 h-4 w-4"/> Chat with Dean/HODs</Button>
                        <Button variant="outline" onClick={() => router.push('/principal/departments')}><Users className="mr-2 h-4 w-4"/> Review Departments</Button>
                        <Button variant="outline" onClick={() => router.push('/principal/proxy-alerts')}>
                            <ShieldAlert className="mr-2 h-4 w-4" /> View All Alerts
                        </Button>
                    </CardContent>
                </Card>

            </div>
        </div>
      </main>
    </div>
  );
}
