'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, ArrowRight, MessageSquare, Megaphone, CheckSquare } from 'lucide-react';
import WelcomeCard from '@/components/WelcomeCard';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function PrincipalDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const { data: activeSessions, isLoading: isSessionsLoading } = useCollection(useMemoFirebase(() => firestore ? query(collection(firestore, 'sessions'), where('status', '==', 'active')) : null, [firestore]));
  const { data: proxyAlerts, isLoading: isAlertsLoading } = useCollection(useMemoFirebase(() => firestore ? query(collection(firestore, 'Proxy_Alerts'), where('status', '==', 'pending'), orderBy('timestamp', 'desc'), limit(5)) : null, [firestore]));
  const { data: allMessages, isLoading: areMessagesLoading } = useCollection(useMemoFirebase(() => firestore ? query(collection(firestore, 'rooms'), orderBy('lastMessageAt', 'desc'), limit(5)) : null, [firestore]));


  const isLoading = isSessionsLoading || isAlertsLoading || areMessagesLoading;
  
  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fadeIn">
        <h1 className="text-2xl font-semibold mb-4">Principal's Command Center</h1>
        <div className="flex flex-col gap-6">
            <WelcomeCard userName={user?.displayName} userRole='admin' />

            <Card>
                <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    <Button onClick={() => router.push('/principal/chat')}>
                        <Megaphone className="mr-2 h-4 w-4" /> New Broadcast
                    </Button>
                     <Button variant="outline" onClick={() => router.push('/principal/approvals')}>
                        <CheckSquare className="mr-2 h-4 w-4" /> Review Approvals
                    </Button>
                    <Button variant="outline" onClick={() => router.push('/principal/proxy-alerts')}>
                        <ShieldAlert className="mr-2 h-4 w-4" /> View All Alerts
                    </Button>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                         <div>
                            <CardTitle>Ongoing Activity</CardTitle>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => router.push('/principal/sessions')}>View All Sessions</Button>
                    </CardHeader>
                    <CardContent>
                        {isSessionsLoading ? <Skeleton className="h-40 w-full"/> : (
                             activeSessions && activeSessions.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Class</TableHead>
                                            <TableHead>Faculty</TableHead>
                                            <TableHead className="text-right">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {activeSessions.slice(0, 5).map((session: any) => (
                                            <TableRow key={session.id}>
                                                <TableCell>
                                                    <div className="font-medium">{session.subject}</div>
                                                    <div className="text-sm text-muted-foreground">{session.courseCode}</div>
                                                </TableCell>
                                                <TableCell>{session.facultyName}</TableCell>
                                                <TableCell className="text-right">
                                                    <Link href={`/principal/sessions/${session.id}`}>
                                                        <Button variant="ghost" size="sm">
                                                            View <ArrowRight className="h-4 w-4 ml-2"/>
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

                 <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <div>
                            <CardTitle>Communication Feed</CardTitle>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => router.push('/principal/chat')}>View All Messages</Button>
                    </CardHeader>
                    <CardContent>
                         {areMessagesLoading ? <Skeleton className="h-40 w-full"/> : (
                             allMessages && allMessages.length > 0 ? (
                                <div className="space-y-3">
                                {allMessages.map((msg: any) => (
                                    <div key={msg.id} className="flex items-center justify-between p-2 rounded-md transition-colors hover:bg-muted/50">
                                        <div className="flex items-center gap-3">
                                            <MessageSquare className="h-5 w-5 text-muted-foreground" />
                                            <div>
                                                <p className="text-sm font-medium">{msg.name}</p>
                                                <p className="text-xs text-muted-foreground truncate max-w-[200px]">{msg.lastMessage}</p>
                                            </div>
                                        </div>
                                        {msg.unreadCount > 0 && <Badge variant="destructive">{msg.unreadCount}</Badge>}
                                    </div>
                                ))}
                                </div>
                             ) : (
                                <div className="text-center text-muted-foreground py-10">No recent messages.</div>
                             )
                         )}
                    </CardContent>
                </Card>
            </div>
        </div>
      </main>
    </div>
  );
}
