
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where, limit, orderBy } from 'firebase/firestore';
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
import { Check, X, ArrowLeft, ShieldCheck, ShieldAlert, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const COLORS = ['#4CAF50', '#F44336'];

const mockUser = {
  uid: 'mock_student_id',
  displayName: 'Student',
  role: 'student' as const,
};

interface ProxyAlert {
    id: string;
    reason: string;
    sessionInfo?: {
        subject: string;
        courseCode: string;
    };
    timestamp: {
        toDate: () => Date;
    };
}

export default function StudentDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const [isClient, setIsClient] = useState(false);
  
  const [isDeviceBound, setIsDeviceBound] = useState(true); // Assume bound by default
  const [isLoadingDeviceStatus, setIsLoadingDeviceStatus] = useState(true);

  useEffect(() => {
    setIsClient(true);
    // Simulate checking if a device is bound.
    const boundStatus = localStorage.getItem('deviceBound');
    setIsDeviceBound(boundStatus === 'true');
    setIsLoadingDeviceStatus(false);
  }, []);
  
  const handleBindDevice = () => {
    // This function is just to update the UI state for the demo.
    // The actual binding logic is on the onboarding page.
    localStorage.setItem('deviceBound', 'true');
    setIsDeviceBound(true);
  }

  const attendanceQuery = useMemo(() => {
    if (!firestore) return null;
    return query(
        collection(firestore, 'attendance'),
        where('studentId', '==', mockUser.uid),
        limit(50) // Limit query for performance in demo
    );
  }, [firestore]);
  const { data: records, isLoading: isAttendanceLoading } = useCollection(attendanceQuery);

  const alertsQuery = useMemo(() => {
      if (!firestore) return null;
      return query(
          collection(firestore, 'Proxy_Alerts'),
          where('studentId', '==', mockUser.uid),
          orderBy('timestamp', 'desc'),
          limit(3)
      );
  }, [firestore]);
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

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-6 animate-fadeIn">
         <Button variant="outline" size="sm" onClick={() => router.push('/')} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Role Selection
        </Button>
        <div className="flex flex-col gap-6">
          <WelcomeCard userName={mockUser.displayName} userRole={mockUser.role} />
          
          {isLoadingDeviceStatus ? <Skeleton className="h-24 w-full" /> : !isDeviceBound && (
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
                <CardTitle className="text-sm font-medium">Recent Notifications</CardTitle>
                <Bell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="p-4 pt-0">
                {areAlertsLoading ? (
                    <div className="space-y-3">
                        <Skeleton className="h-12 w-full" />
                    </div>
                ) : alerts && alerts.length > 0 ? (
                    <div className="space-y-3">
                        {alerts.map(alert => (
                            <div key={alert.id} className="flex items-start gap-3 p-2 rounded-lg bg-destructive/10 border border-destructive/20">
                                <div className="bg-destructive/10 p-2 rounded-full">
                                    <ShieldAlert className="h-5 w-5 text-destructive" />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-destructive">{alert.reason}</p>
                                    <p className="text-xs text-destructive/80">
                                        For class: {alert.sessionInfo?.subject || 'N/A'} on {alert.timestamp?.toDate().toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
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
          
           <Link href="/student/attendance?tab=stats" className="block">
            <Card className="animate-slideUpAndFade hover:bg-muted/50 transition-colors" style={{animationDelay: '300ms'}}>
              <CardHeader className="text-center p-4 md:p-6">
                <CardTitle>Attendance Overview</CardTitle>
                <CardDescription>
                  Your attendance summary so far. Click to see more details.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center p-4 pt-0 md:p-6 md:pt-0">
              {isAttendanceLoading || !isClient ? (
                  <div className="flex flex-col items-center gap-4">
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
