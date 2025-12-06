
'use client';
import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import WelcomeCard from '@/components/WelcomeCard';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { UserX, CheckSquare, ShieldAlert, MessageSquare } from 'lucide-react';
import { collection, query, collectionGroup, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

interface StudentProfile {
    id: string;
    name: string;
    role: 'student';
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
}

const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';
const isCountableStatus = (status: AttendanceRecord['status']) => isPresentStatus(status) || status === 'absent' || status === 'rejected';

export default function DeanDashboard() {
  const router = useRouter();
  const { user } = useUser();
  const firestore = useFirestore();

  // Fetch all students across the institution
  const studentsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'student')) : null, [firestore]);
  const { data: allStudents, isLoading: studentsLoading } = useCollection<StudentProfile>(studentsQuery);

  // Fetch all attendance records across the institution
  const attendanceQuery = useMemoFirebase(() => firestore ? collectionGroup(firestore, 'attendance') : null, [firestore]);
  const { data: attendanceRecords, isLoading: attendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);

  // Fetch all pending proxy alerts
  const alertsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'Proxy_Alerts'), where('status', '==', 'pending')) : null, [firestore]);
  const { data: pendingAlerts, isLoading: alertsLoading } = useCollection(alertsQuery);
  
  // Fetch all fee adjustment requests pending the Dean's recommendation
  const feeAdjustmentsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'fee_adjustments'), where('status', '==', 'Pending'), where('currentApprover', '==', 'Dean')) : null, [firestore]);
  const { data: pendingFeeAdjustments, isLoading: feeAdjustmentsLoading } = useCollection(feeAdjustmentsQuery);

  // Correctly calculate students at risk based on all attendance data
  const studentsBelow75 = useMemo(() => {
      if (!allStudents || !attendanceRecords) return 0;
      
      const studentStats: Record<string, { present: number, total: number }> = {};
      
      // Aggregate attendance for every student
      attendanceRecords.forEach(rec => {
          if (!isCountableStatus(rec.status)) return;
          if (!studentStats[rec.studentId]) {
              studentStats[rec.studentId] = { present: 0, total: 0 };
          }
          studentStats[rec.studentId].total++;
          if(isPresentStatus(rec.status)) {
              studentStats[rec.studentId].present++;
          }
      });
      
      let atRiskCount = 0;
      // Iterate through all students and check their aggregated attendance
      for (const student of allStudents) {
          const stats = studentStats[student.id];
          if (stats && stats.total > 5) { // Only count students with a meaningful number of records
              const percentage = Math.round((stats.present / stats.total) * 100);
              if (percentage < 75) {
                  atRiskCount++;
              }
          }
      }
      return atRiskCount;
  }, [allStudents, attendanceRecords]);

  const isLoading = studentsLoading || attendanceLoading || alertsLoading || feeAdjustmentsLoading;

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fadeIn">
        <h1 className="text-2xl font-semibold mb-4">Dean's Dashboard</h1>
        <div className="flex flex-col gap-6">
            <WelcomeCard userName={user?.displayName} userRole='admin' />

             <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                <CardHeader>
                    <CardTitle>Academic Integrity Overview</CardTitle>
                    <CardDescription>Key metrics requiring your attention across all departments.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Students Below 75%</CardTitle>
                                <UserX className="h-4 w-4 text-destructive" />
                            </CardHeader>
                            <CardContent>
                                {isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold text-destructive">{studentsBelow75}</div>}
                                <p className="text-xs text-muted-foreground">At risk of ineligibility</p>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Pending Fee Requests</CardTitle>
                                 <CheckSquare className="h-4 w-4 text-yellow-600" />
                            </CardHeader>
                            <CardContent>
                                {isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold text-yellow-600">{pendingFeeAdjustments?.length || 0}</div>}
                                 <p className="text-xs text-muted-foreground">For Dean's recommendation</p>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Active Proxy Alerts</CardTitle>
                                 <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                {isLoading ? <Skeleton className="h-8 w-12"/> : <div className="text-2xl font-bold">{pendingAlerts?.length || 0}</div>}
                                 <p className="text-xs text-muted-foreground">Suspicious activities detected</p>
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>

             <Card>
                <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => router.push('/chat')}>
                        <MessageSquare className="mr-2 h-4 w-4"/> Message All HODs
                    </Button>
                     <Button variant="outline" onClick={() => router.push('/dean/approvals')}>
                        <CheckSquare className="mr-2 h-4 w-4"/> Review Requests
                    </Button>
                    <Button variant="outline" onClick={() => router.push('/dean/defaulters')}>
                        <UserX className="mr-2 h-4 w-4"/> Open Defaulters List
                    </Button>
                </CardContent>
            </Card>

        </div>
      </main>
    </div>
  );
}
