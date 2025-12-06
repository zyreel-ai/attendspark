
'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import WelcomeCard from '@/components/WelcomeCard';
import { useFirestore, useCollection, useUser, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, ShieldAlert, Percent, Calendar, AlertTriangle, UserX } from 'lucide-react';
import { collection, query, where, doc, collectionGroup, orderBy } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Class } from '@/app/admin/timetable/page';

interface UserProfile {
    id: string;
    name: string;
    role: 'student' | 'faculty' | 'admin';
    department?: string;
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
}

const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';
const isCountableStatus = (status: AttendanceRecord['status']) => isPresentStatus(status) || status === 'absent' || status === 'rejected';
const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];


export default function HODDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const today = useMemo(() => daysOfWeek[new Date().getDay()], []);

  const hodProfileQuery = useMemoFirebase(() => firestore && user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
  const { data: hodProfile, isLoading: hodProfileLoading } = useDoc<UserProfile>(hodProfileQuery);
  const hodDepartment = hodProfile?.department;

  const facultyQuery = useMemoFirebase(() => {
    if (!firestore || !hodDepartment) return null;
    return query(collection(firestore, 'public_profiles'), where('role', '==', 'faculty'), where('department', '==', hodDepartment));
  }, [firestore, hodDepartment]);
  const { data: faculty, isLoading: facultyLoading } = useCollection<UserProfile>(facultyQuery);

  const studentsQuery = useMemoFirebase(() => {
    if (!firestore || !hodDepartment) return null;
    return query(collection(firestore, 'public_profiles'), where('role', '==', 'student'), where('department', '==', hodDepartment));
  }, [firestore, hodDepartment]);
  const { data: students, isLoading: studentsLoading } = useCollection<UserProfile>(studentsQuery);

  const studentIds = useMemo(() => students?.map(s => s.id) || [], [students]);

  // Fetch all attendance for the entire department. This could be large, but is more accurate.
  // In a production app with millions of records, this would be pre-calculated on the backend.
  const attendanceQuery = useMemoFirebase(() => {
    if (!firestore || !hodDepartment) return null;
    return query(collectionGroup(firestore, 'attendance'), where('department', '==', hodDepartment));
  }, [firestore, hodDepartment]);
  const { data: attendanceRecords, isLoading: attendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);


  const alertsQuery = useMemoFirebase(() => {
    if (!firestore || studentIds.length === 0) return null;
    return query(collection(firestore, 'Proxy_Alerts'), where('studentId', 'in', studentIds.slice(0, 30)), where('status', '==', 'pending'));
  }, [firestore, studentIds]);
  const { data: alerts, isLoading: alertsLoading } = useCollection(alertsQuery);

  const todaysClassesQuery = useMemoFirebase(() => {
      if(!firestore || !hodDepartment) return null;
      return query(collection(firestore, 'timetable'), where('department', '==', hodDepartment), where('archived', '!=', true), where('dayOfWeek', '==', today))
  }, [firestore, hodDepartment, today]);
  const { data: todaysClasses, isLoading: classesLoading } = useCollection<Class>(todaysClassesQuery);

  const clashesQuery = useMemoFirebase(() => {
    if (!firestore || !hodDepartment) return null;
    return query(collection(firestore, 'clashes'), where('department', '==', hodDepartment), where('resolved', '==', false), orderBy('detectedAt', 'desc'));
  }, [firestore, hodDepartment]);
  const { data: clashes, isLoading: clashesLoading } = useCollection(clashesQuery);
  
  const departmentStats = useMemo(() => {
    if (!attendanceRecords || attendanceRecords.length === 0 || !students || students.length === 0) {
      return { departmentAttendance: 0, studentsAtRisk: 0 };
    }

    const countableRecords = attendanceRecords.filter(r => isCountableStatus(r.status));
    const presentCount = countableRecords.filter(r => isPresentStatus(r.status)).length;
    const departmentAttendance = countableRecords.length > 0 ? Math.round((presentCount / countableRecords.length) * 100) : 0;

    const studentStats: Record<string, { present: number, total: number }> = {};
    countableRecords.forEach(rec => {
      if (!studentStats[rec.studentId]) studentStats[rec.studentId] = { present: 0, total: 0 };
      studentStats[rec.studentId].total++;
      if (isPresentStatus(rec.status)) studentStats[rec.studentId].present++;
    });

    let atRiskCount = 0;
    students.forEach(s => {
      const stats = studentStats[s.id];
      // Only count students with a meaningful number of records to avoid skewing data
      if (stats && stats.total > 5) { 
        const percentage = Math.round((stats.present / stats.total) * 100);
        if (percentage < 75) atRiskCount++;
      }
    });

    return { departmentAttendance, studentsAtRisk: atRiskCount };
  }, [attendanceRecords, students]);

  const isLoading = isUserLoading || hodProfileLoading || facultyLoading || studentsLoading || attendanceLoading || alertsLoading || classesLoading || clashesLoading;

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fadeIn">
        <h1 className="text-2xl font-semibold mb-4">HOD Dashboard</h1>
        <div className="flex flex-col gap-6">
            <WelcomeCard userName={user?.displayName} userRole='admin' />

             <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                <CardHeader>
                    <CardTitle>Department Live Status</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard isLoading={isLoading} title="Dept. Attendance" value={departmentStats.departmentAttendance} icon={<Percent />} />
                        <StatCard isLoading={isLoading} title="Faculty Strength" value={faculty?.length || 0} icon={<Users />} />
                        <StatCard isLoading={isLoading} title="Pending Alerts" value={alerts?.length || 0} icon={<ShieldAlert />} />
                        <StatCard isLoading={isLoading} title="Students At Risk" value={departmentStats.studentsAtRisk} icon={<UserX />} />
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Today's Schedule ({today})</CardTitle>
                        <CardDescription>All classes scheduled for today in the {hodDepartment} department.</CardDescription>
                    </CardHeader>
                    <CardContent className="max-h-96 overflow-y-auto">
                        {isLoading ? <Skeleton className="h-48 w-full"/> : (
                             todaysClasses && todaysClasses.length > 0 ? (
                                <div className="space-y-3">
                                {todaysClasses.map(c => (
                                     <div key={c.id} className="flex items-center justify-between p-2 border rounded-lg">
                                        <div>
                                            <p className="font-semibold">{c.subject}</p>
                                            <p className="text-sm text-muted-foreground">{c.facultyName} | {c.startTime} - {c.endTime}</p>
                                        </div>
                                         <Badge variant="outline">Year {c.year}, Sec {c.section}</Badge>
                                     </div>
                                ))}
                                </div>
                             ) : (
                                <div className="text-center text-muted-foreground py-10">No classes scheduled for today.</div>
                             )
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Urgent Action Items</CardTitle>
                        <CardDescription>High-priority alerts and schedule clashes requiring your attention.</CardDescription>
                    </CardHeader>
                     <CardContent className="max-h-96 overflow-y-auto space-y-3">
                        {isLoading ? <Skeleton className="h-48 w-full"/> : (
                           (clashes?.length || 0) + (alerts?.length || 0) === 0 ? (
                                <div className="text-center text-muted-foreground py-10">No urgent items found.</div>
                            ) : (
                                <>
                                    {clashes?.map((c: any) => (
                                        <Alert key={c.id} variant="destructive">
                                            <AlertTriangle className="h-4 w-4" />
                                            <AlertTitle>Schedule Clash!</AlertTitle>
                                            <AlertDescription>{c.message}</AlertDescription>
                                        </Alert>
                                    ))}
                                    {alerts?.map((a: any) => (
                                         <Alert key={a.id}>
                                            <ShieldAlert className="h-4 w-4" />
                                            <AlertTitle>Proxy Alert: {a.reason}</AlertTitle>
                                            <AlertDescription>For student {a.studentId.substring(0,8)}... on {a.timestamp.toDate().toLocaleDateString()}</AlertDescription>
                                        </Alert>
                                    ))}
                                </>
                            )
                        )}
                     </CardContent>
                </Card>
            </div>
             <Card>
                <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    <Button asChild variant="outline"><Link href="/hod/timetable"><Calendar className="mr-2 h-4 w-4" /> Manage Timetable</Link></Button>
                    <Button asChild variant="outline"><Link href="/hod/faculty"><Users className="mr-2 h-4 w-4" /> View Faculty</Link></Button>
                    <Button asChild variant="outline"><Link href="/hod/students"><UserX className="mr-2 h-4 w-4" /> Manage Students</Link></Button>
                    <Button asChild variant="destructive"><Link href="/hod/alerts"><ShieldAlert className="mr-2 h-4 w-4" /> Review Alerts</Link></Button>
                </CardContent>
            </Card>

        </div>
      </main>
    </div>
  );
}

const StatCard = ({ title, value, icon, isLoading }: { title: string, value: number, icon: React.ReactNode, isLoading: boolean }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <div className="text-muted-foreground">{icon}</div>
        </CardHeader>
        <CardContent>
            {isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{value}</div>}
        </CardContent>
    </Card>
);

    