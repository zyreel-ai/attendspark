'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import Header from '@/components/Header';
import { Skeleton } from '@/components/ui/skeleton';
import BottomNavigation from '@/components/BottomNavigation';
import WelcomeCard from '@/components/WelcomeCard';
import Link from 'next/link';
import { Check, X } from 'lucide-react';

const COLORS = ['#4CAF50', '#F44336'];

function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex-1 p-4 md:p-6">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-36 w-full" />
           <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
            </div>
          <Skeleton className="h-64 w-full" />
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}

export default function StudentDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const attendanceQuery = useMemo(() => {
    // For guest users (user but no role), user.uid will be the anonymous uid, fetching no records. This is fine for a demo.
    if (!user || !firestore) return null;
    return query(
        collection(firestore, 'attendance'),
        where('studentId', '==', user.uid)
    );
  }, [user, firestore]);
  const { data: records, isLoading: isAttendanceLoading } = useCollection(attendanceQuery);

  const stats = useMemo(() => {
    if (!records) return { present: 0, absent: 0, percentage: 0, total: 0 };
    const consideredRecords = records.filter(r => r.status === 'present' || r.status === 'absent');
    const present = consideredRecords.filter(r => r.status === 'present').length;
    const total = consideredRecords.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent: total - present, percentage, total };
  }, [records]);

  const chartData = [
    { name: 'Present', value: stats.present },
    { name: 'Absent', value: stats.absent },
  ].filter(d => d.value > 0);

  useEffect(() => {
    if (isUserLoading) {
      return; // Wait until user state is loaded.
    }
    if (!user) {
      router.push('/login'); // If no user at all, send to login.
      return;
    }
    if (user.status === 'incomplete') {
        router.push('/onboarding/resume'); // If user exists but profile is incomplete.
        return;
    }
    // If a user has a role, but it's not student, redirect them.
    // Guests (anonymous users) have no role, so this condition is false for them.
    if (user.role && user.role !== 'student') {
      router.push(`/${user.role}/dashboard`);
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user) {
    return <DashboardSkeleton />;
  }

  // Final check to ensure only correct role or guests see the page.
  if (user.role && user.role !== 'student') {
      return <DashboardSkeleton />;
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-6 animate-fadeIn">
        <div className="flex flex-col gap-4">
          <WelcomeCard userName={user.displayName} userRole={user.role || 'student'} />
          
          <div className="grid gap-4 sm:grid-cols-2">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                        <CardTitle className="text-sm font-medium">Classes Attended</CardTitle>
                        <Check className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <div className="text-2xl font-bold">{stats.present}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                        <CardTitle className="text-sm font-medium">Classes Missed</CardTitle>
                        <X className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <div className="text-2xl font-bold">{stats.absent}</div>
                    </CardContent>
                </Card>
           </div>
          
           <Link href="/student/attendance?tab=stats" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade" style={{animationDelay: '150ms'}}>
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
                      <Skeleton className="h-8 w-40" />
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
                      <p className="text-sm text-muted-foreground">({stats.present} of {stats.total} classes attended)</p>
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
