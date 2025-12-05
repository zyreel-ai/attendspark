'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import WelcomeCard from '@/components/WelcomeCard';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, ShieldAlert, Percent } from 'lucide-react';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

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


export default function ProfessorDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const professorProfileQuery = useMemoFirebase(() => firestore && user ? query(collection(firestore, 'public_profiles'), where('__name__', '==', user.uid)) : null, [firestore, user]);
  const { data: professorProfileData, isLoading: professorProfileLoading } = useCollection<UserProfile>(professorProfileQuery);
  const professorProfile = useMemo(() => professorProfileData?.[0], [professorProfileData]);

  const facultyQuery = useMemoFirebase(() => {
    if (!firestore || !professorProfile?.department) return null;
    return query(
      collection(firestore, 'public_profiles'),
      where('role', '==', 'faculty'),
      where('department', '==', professorProfile.department)
    );
  }, [firestore, professorProfile]);
  const { data: faculty, isLoading: facultyLoading } = useCollection<UserProfile>(facultyQuery);

  const studentsQuery = useMemoFirebase(() => {
    if (!firestore || !professorProfile?.department) return null;
    return query(
      collection(firestore, 'public_profiles'),
      where('role', '==', 'student'),
      where('department', '==', professorProfile.department)
    );
  }, [firestore, professorProfile]);
  const { data: students, isLoading: studentsLoading } = useCollection<UserProfile>(studentsQuery);

  const studentIds = useMemo(() => students?.map(s => s.id) || [], [students]);

  const attendanceQuery = useMemoFirebase(() => {
    if (!firestore || studentIds.length === 0) return null;
    return query(
        collection(firestore, 'attendance'),
        where('studentId', 'in', studentIds.slice(0, 10))
    );
  }, [firestore, studentIds]);
  const { data: attendanceRecords, isLoading: attendanceLoading } = useCollection(attendanceQuery);

  const alertsQuery = useMemoFirebase(() => {
    if (!firestore || studentIds.length === 0) return null;
    return query(
      collection(firestore, 'Proxy_Alerts'),
      where('studentId', 'in', studentIds.slice(0, 10))
    );
  }, [firestore, studentIds]);
  const { data: alerts, isLoading: alertsLoading } = useCollection(alertsQuery);
  
  const departmentAttendance = useMemo(() => {
      if (!attendanceRecords || attendanceRecords.length === 0) return 0;
      const countableRecords = attendanceRecords.filter(r => isCountableStatus(r.status));
      if (countableRecords.length === 0) return 0;
      const presentCount = countableRecords.filter(r => isPresentStatus(r.status)).length;
      return Math.round((presentCount / countableRecords.length) * 100);
  }, [attendanceRecords]);

  const isLoading = isUserLoading || professorProfileLoading || facultyLoading || studentsLoading || attendanceLoading || alertsLoading;

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fadeIn">
        <h1 className="text-2xl font-semibold mb-4">Professor's Dashboard</h1>
        <div className="flex flex-col gap-6">
            <WelcomeCard userName={user?.displayName} userRole='faculty' />

             <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                <CardHeader>
                    <CardTitle>Department Overview</CardTitle>
                    <CardDescription>Your department's live attendance and faculty status.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Department Attendance</CardTitle>
                                <Percent className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                {isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{departmentAttendance}%</div>}
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Faculty on Campus</CardTitle>
                                <Users className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                {isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{faculty?.length || 0}</div>}
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Proxy Alerts</CardTitle>
                                <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                {isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold text-destructive">{alerts?.filter(a => (a as any).status === 'pending').length || 0}</div>}
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>

        </div>
      </main>
    </div>
  );
}
