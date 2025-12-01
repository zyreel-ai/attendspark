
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
  CardDescription,
} from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import BottomNavigation from '@/components/BottomNavigation';
import WelcomeCard from '@/components/WelcomeCard';
import Link from 'next/link';
import { Check, X, ShieldAlert, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const COLORS = ['#4CAF50', '#F44336'];

interface AttendanceRecord {
  id: string;
  status: 'present' | 'absent' | 'accepted' | 'rejected' | 'pending';
  studentId: string;
}

interface UserProfile {
  deviceBound?: boolean;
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

export default function StudentDashboard() {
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
    // THIS IS THE CRITICAL FIX: Use collectionGroup to query all attendance subcollections.
    return query(
        collectionGroup(firestore, 'attendance'),
        where('studentId', '==', user.uid)
    );
  }, [firestore, user?.uid]);
  const { data: records, isLoading: isAttendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);
  
  const alertsQuery = useMemoFirebase(() => {
      if (!firestore || !user?.uid) return null;
      return query(
          collection(firestore, 'Proxy_Alerts'),
          where('studentId', '==', user.uid),
          orderBy('timestamp', 'desc')
      );
  }, [firestore, user?.uid]);
  const { data: alerts, isLoading: areAlertsLoading } = useCollection<ProxyAlert>(alertsQuery);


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

  const pendingAlerts = useMemo(() => {
    if (!alerts) return [];
    return alerts.filter(alert => alert.status === 'pending');
  }, [alerts]);

  const isLoading = isAuthLoading || isProfileLoading || isAttendanceLoading || areAlertsLoading;

  if (isLoading) {
    return (
       <div className="flex min-h-screen w-full flex-col">
        <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-6 animate-pulse">
            <div className="flex flex-col gap-6">
                 <Card><CardHeader><Skeleton className="h-8 w-48" /><Skeleton className="h-5 w-64 mt-2" /></CardHeader><CardContent><Skeleton className="h-6 w-full" /></CardContent></Card>
                 <Skeleton className="h-24 w-full" />
                 <Card><CardHeader><Skeleton className="h-6 w-32" /></CardHeader><CardContent><Skeleton className="h-12 w-full" /></CardContent></Card>
                 <div className="grid gap-4 sm:grid-cols-2">
                    <Card><CardHeader><Skeleton className="h-5 w-24" /></CardHeader><CardContent><Skeleton className="h-8 w-16" /></CardContent></Card>
                    <Card><CardHeader><Skeleton className="h-5 w-24" /></CardHeader><CardContent><Skeleton className="h-8 w-16" /></CardContent></Card>
                 </div>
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
          
          {userProfile?.deviceBound === false && (
             <Alert variant="destructive" className="animate-slideUpAndFade">
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle>Action Required: Secure Your Account</AlertTitle>
                <AlertDescription className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-1">
                    You must bind this device to mark attendance.
                    <Link href="/student/onboarding" passHref>
                        <Button size="sm" className="mt-2 sm:mt-0">Secure Device</Button>
                    </Link>
                </AlertDescription>
            </Alert>
          )}

          <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle>Recent Notifications</CardTitle>
                <Bell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="p-4 pt-0">
                 {areAlertsLoading ? (
                    <Skeleton className="h-12 w-full" />
                 ) : pendingAlerts && pendingAlerts.length > 0 ? (
                    <div className="space-y-2">
                        {pendingAlerts.slice(0, 3).map(alert => (
                             <Alert key={alert.id} variant="destructive">
                                <ShieldAlert className="h-4 w-4" />
                                <AlertTitle>{alert.reason}</AlertTitle>
                                <AlertDescription>
                                    Flagged during {alert.sessionInfo?.subject || 'a recent class'} on {alert.timestamp.toDate().toLocaleDateString()}. Your attendance may be invalid.
                                </AlertDescription>
                            </Alert>
                        ))}
                    </div>
                 ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No new security alerts.</p>
                 )}
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
                <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                        <CardTitle className="text-sm font-medium">Classes Attended</CardTitle>
                        <Check className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                         {isAttendanceLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{stats.present}</div>}
                    </CardContent>
                </Card>
                <Card className="animate-slideUpAndFade" style={{animationDelay: '250ms'}}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                        <CardTitle className="text-sm font-medium">Classes Missed</CardTitle>
                        <X className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        {isAttendanceLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{stats.absent}</div>}
                    </CardContent>
                </Card>
           </div>
          
           <Link href="/student/timetable" className="block">
            <Card className="animate-slideUpAndFade hover:bg-muted/50 transition-colors" style={{animationDelay: '300ms'}}>
              <CardHeader className="text-center p-4 md:p-6">
                <CardTitle>Attendance Overview</CardTitle>
                <CardDescription>
                  Your attendance summary so far. Click to see more details.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center p-4 pt-0 md:p-6 md:pt-0">
              {isAttendanceLoading || !isClient ? (
                  <div className="flex flex-col items-center gap-4 animate-pulse">
                      <Skeleton className="h-48 w-48 rounded-full" />
                      <Skeleton className="h-8 w-40 mt-2" />
                  </div>
              ) : (
                  <div className="flex flex-col items-center gap-2">
                      <div className="h-48 w-48">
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
                      <div className="text-2xl font-bold">
                          {stats.percentage}% Present
                      </div>
                  </div>
              )}
              </CardContent>
            </Card>
          </Link>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
