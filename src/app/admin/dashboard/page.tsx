
'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, GraduationCap, Monitor, ShieldAlert, BookOpen, AlertTriangle, ArrowRight } from 'lucide-react';
import WelcomeCard from '@/components/WelcomeCard';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  href: string;
  isLoading: boolean;
  delay: number;
}

const StatCard = ({ title, value, icon, href, isLoading, delay }: StatCardProps) => {
    const router = useRouter();
    return (
        <Card 
            className="animate-slideUpAndFade hover:bg-muted/50 transition-colors cursor-pointer" 
            style={{ animationDelay: `${delay}ms` }}
            onClick={() => router.push(href)}
        >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                {icon}
            </CardHeader>
            <CardContent>
                {isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{value}</div>}
            </CardContent>
        </Card>
    );
};

export default function AdminDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const { data: students, isLoading: areStudentsLoading } = useCollection(useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'student')) : null, [firestore]));
  const { data: faculty, isLoading: areFacultyLoading } = useCollection(useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'faculty')) : null, [firestore]));
  const { data: activeSessions, isLoading: isSessionsLoading } = useCollection(useMemoFirebase(() => firestore ? query(collection(firestore, 'sessions'), where('status', '==', 'active')) : null, [firestore]));
  const { data: proxyAlerts, isLoading: isAlertsLoading } = useCollection(useMemoFirebase(() => firestore ? query(collection(firestore, 'Proxy_Alerts'), where('status', '==', 'pending'), orderBy('timestamp', 'desc'), limit(5)) : null, [firestore]));
  const { data: courses, isLoading: areCoursesLoading } = useCollection(useMemoFirebase(() => firestore ? collection(firestore, 'courses') : null, [firestore]));

  
  const isLoading = areStudentsLoading || areFacultyLoading || isSessionsLoading || isAlertsLoading || areCoursesLoading;
  
  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fadeIn">
        <h1 className="text-2xl font-semibold mb-4">Admin Dashboard</h1>
        <div className="flex flex-col gap-6">
            <WelcomeCard userName={user?.displayName} userRole='admin' />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                <StatCard title="Total Students" value={students?.length ?? 0} icon={<Users className="h-4 w-4 text-muted-foreground" />} href="/admin/users?tab=student" isLoading={isLoading} delay={100} />
                <StatCard title="Total Faculty" value={faculty?.length ?? 0} icon={<GraduationCap className="h-4 w-4 text-muted-foreground" />} href="/admin/users?tab=faculty" isLoading={isLoading} delay={150} />
                <StatCard title="Total Courses" value={courses?.length ?? 0} icon={<BookOpen className="h-4 w-4 text-muted-foreground" />} href="/admin/courses" isLoading={isLoading} delay={200} />
                <StatCard title="Active Sessions" value={activeSessions?.length ?? 0} icon={<Monitor className="h-4 w-4 text-muted-foreground" />} href="/admin/sessions" isLoading={isLoading} delay={250} />
                <StatCard title="Pending Alerts" value={proxyAlerts?.length ?? 0} icon={<ShieldAlert className="h-4 w-4 text-muted-foreground" />} href="/admin/proxy-alerts" isLoading={isLoading} delay={300} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <Card className="animate-slideUpAndFade" style={{animationDelay: '400ms'}}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                         <div>
                            <CardTitle>Ongoing Activity</CardTitle>
                            <CardDescription>A live look at current campus sessions.</CardDescription>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => router.push('/admin/sessions')}>View All Sessions</Button>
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
                                                    <Link href={`/admin/sessions/${session.id}`}>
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

                 <Card className="animate-slideUpAndFade" style={{animationDelay: '500ms'}}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <div>
                            <CardTitle>Recent Proxy Alerts</CardTitle>
                            <CardDescription>Suspicious activities that need review.</CardDescription>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => router.push('/admin/proxy-alerts')}>View All Alerts</Button>
                    </CardHeader>
                    <CardContent>
                         {isAlertsLoading ? <Skeleton className="h-40 w-full"/> : (
                             proxyAlerts && proxyAlerts.length > 0 ? (
                                <div className="space-y-3">
                                {proxyAlerts.map((alert: any) => (
                                    <div key={alert.id} className="flex items-center justify-between p-2 rounded-md transition-colors hover:bg-muted/50">
                                        <div className="flex items-center gap-3">
                                            <AlertTriangle className="h-5 w-5 text-destructive" />
                                            <div>
                                                <p className="text-sm font-medium">{alert.reason}</p>
                                                <p className="text-xs text-muted-foreground">{alert.studentName || 'Unknown Student'} - {new Date(alert.timestamp.toDate()).toLocaleTimeString()}</p>
                                            </div>
                                        </div>
                                        <Badge variant={alert.level === 'Critical' ? 'destructive' : 'secondary'}>{alert.level}</Badge>
                                    </div>
                                ))}
                                </div>
                             ) : (
                                <div className="text-center text-muted-foreground py-10">No pending alerts.</div>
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
