
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, useUser, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit, orderBy, collectionGroup, doc } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import BottomNavigation from '@/components/BottomNavigation';
import WelcomeCard from '@/components/WelcomeCard';
import Link from 'next/link';
import { ShieldAlert, Bell, Banknote, Calendar } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const COLORS = ['#4CAF50', '#F44336'];

interface AttendanceRecord {
  id: string;
  status: 'present' | 'absent' | 'accepted' | 'rejected' | 'pending';
  studentId: string;
}

interface FeeInvoice {
    id: string;
    amountDue: number;
    amountPaid: number;
    status: "pending" | "partial" | "paid" | "overdue";
}

interface UserProfile {
  // No specific properties needed here for now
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
    status: 'pending' | 'approved' | 'denied';
}

export default function StudentHomePage() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading: isAuthLoading } = useUser();
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
  }, []);

  const userDocRef = useMemoFirebase(() => {
    if(!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  const attendanceQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    // This now queries the subcollection across all sessions
    return query(
        collectionGroup(firestore, 'students'),
        where('studentId', '==', user.uid)
    );
  }, [firestore, user?.uid]);
  const { data: records, isLoading: isAttendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);

  const feeQuery = useMemoFirebase(() => {
      if(!firestore || !user?.uid) return null;
      return query(
          collection(firestore, 'fee_invoices'),
          where('studentId', '==', user.uid),
          where('status', 'in', ['pending', 'partial', 'overdue'])
      );
  }, [firestore, user?.uid]);
  const { data: dueInvoices, isLoading: areFeesLoading } = useCollection<FeeInvoice>(feeQuery);
  
  const alertsQuery = useMemoFirebase(() => {
      if (!firestore || !user?.uid) return null;
      return query(
          collection(firestore, 'Proxy_Alerts'),
          where('studentId', '==', user.uid),
          where('status', '==', 'pending'),
          orderBy('timestamp', 'desc')
      );
  }, [firestore, user?.uid]);
  const { data: pendingAlerts, isLoading: areAlertsLoading } = useCollection<ProxyAlert>(alertsQuery);

  const stats = useMemo(() => {
    if (!records) return { present: 0, absent: 0, percentage: 0, total: 0 };
    const isPresentStatus = (status: string) => status === 'present' || status === 'accepted';
    const isCountableStatus = (status: string) => isPresentStatus(status) || status === 'absent' || status === 'rejected';
    
    const consideredRecords = records.filter(r => isCountableStatus(r.status));
    const present = consideredRecords.filter(r => isPresentStatus(r.status)).length;
    const total = consideredRecords.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent: total - present, percentage, total };
  }, [records]);

  const chartData = [
    { name: 'Present', value: stats.present },
    { name: 'Absent', value: stats.absent },
  ].filter(d => d.value > 0);

  const isLoading = isAuthLoading || isProfileLoading || isAttendanceLoading || areAlertsLoading || areFeesLoading;

  if (isLoading) {
    return (
       <div className="flex min-h-screen w-full flex-col">
        <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-6 animate-pulse">
            <div className="flex flex-col gap-6">
                 <Card><CardHeader><Skeleton className="h-8 w-64 mb-2" /><Skeleton className="h-5 w-48" /></CardHeader><CardContent><blockquote className="border-l-2 pl-4"><Skeleton className="h-4 w-full" /></blockquote></CardContent></Card>
                 <Card><CardHeader className="text-center"><Skeleton className="h-8 w-48 mx-auto"/><Skeleton className="h-4 w-64 mt-2 mx-auto"/></CardHeader><CardContent className="flex justify-center"><Skeleton className="h-48 w-48 rounded-full" /></CardContent></Card>
            </div>
        </main>
        <BottomNavigation />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-6 animate-fadeIn">
        <div className="flex flex-col gap-6">
          <WelcomeCard userName={user?.displayName} userRole='student' />
          
          {pendingAlerts && pendingAlerts.length > 0 && (
            <Card className="animate-slideUpAndFade border-destructive" style={{animationDelay: '100ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                    <CardTitle>Security Notifications ({pendingAlerts.length})</CardTitle>
                    <Bell className="h-4 w-4 text-destructive" />
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <div className="space-y-2">
                         <Alert variant="destructive">
                            <ShieldAlert className="h-4 w-4" />
                            <AlertTitle>You have {pendingAlerts.length} pending security alert(s)!</AlertTitle>
                            <AlertDescription>
                                Your attendance for one or more sessions may be invalid. Please contact administration.
                            </AlertDescription>
                        </Alert>
                    </div>
                </CardContent>
            </Card>
          )}

           <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
              <CardHeader className="text-center p-4 md:p-6">
                <CardTitle>My Attendance Overview</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col md:flex-row items-center justify-center gap-6 p-4 pt-0 md:p-6 md:pt-0">
                {isAttendanceLoading || !isClient ? (
                  <div className="flex flex-col items-center gap-4 animate-pulse w-full">
                      <Skeleton className="h-48 w-48 rounded-full" />
                  </div>
                ) : (
                  <>
                    <div className="h-48 w-48 shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            >
                            {chartData.map((entry, index) => (
                                <Cell
                                key={`cell-${index}`}
                                fill={COLORS[index % COLORS.length]}
                                />
                            ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-2 gap-4 w-full">
                        <div className="flex flex-col items-center justify-center p-4 bg-muted rounded-lg">
                            <span className="text-3xl font-bold">{stats.percentage}%</span>
                            <span className="text-sm text-muted-foreground">Present Rate</span>
                        </div>
                         <div className="flex flex-col items-center justify-center p-4 bg-muted rounded-lg">
                            <span className="text-3xl font-bold">{stats.total}</span>
                            <span className="text-sm text-muted-foreground">Total Classes</span>
                        </div>
                         <div className="flex flex-col items-center justify-center p-4 bg-green-50 rounded-lg dark:bg-green-900/30">
                            <span className="text-3xl font-bold text-green-600">{stats.present}</span>
                            <span className="text-sm text-muted-foreground">Attended</span>
                        </div>
                         <div className="flex flex-col items-center justify-center p-4 bg-red-50 rounded-lg dark:bg-red-900/30">
                            <span className="text-3xl font-bold text-red-600">{stats.absent}</span>
                            <span className="text-sm text-muted-foreground">Missed</span>
                        </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link href="/student/timetable" className="block">
                <Card className="animate-slideUpAndFade h-full hover:bg-muted/50 transition-colors" style={{animationDelay: '300ms'}}>
                  <CardHeader className="text-center p-4">
                    <CardTitle>View Full Timetable</CardTitle>
                  </CardHeader>
                </Card>
              </Link>
              <Link href="/student/fees" className="block">
                <Card className="animate-slideUpAndFade h-full hover:bg-muted/50 transition-colors" style={{animationDelay: '400ms'}}>
                  <CardHeader className="text-center p-4">
                    <CardTitle>Manage My Fees</CardTitle>
                  </CardHeader>
                </Card>
              </Link>
           </div>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}

    