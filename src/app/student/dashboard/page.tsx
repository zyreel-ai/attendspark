'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import Header from '@/components/Header';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';

const COLORS = ['#4CAF50', '#F44336'];

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    facultyName: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
}

export default function StudentDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  const attendanceQuery = useMemo(() => {
    if (!user || !firestore) return null;
    return query(
        collection(firestore, 'attendance'),
        where('studentId', '==', user.uid)
    );
  }, [user, firestore]);
  const { data: records, isLoading: isAttendanceLoading } = useCollection(attendanceQuery);

  const stats = useMemo(() => {
    if (!records) return { present: 0, absent: 0, percentage: 0, total: 0 };
    const present = records.filter(r => r.status === 'present').length;
    const total = records.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent: total - present, percentage, total };
  }, [records]);

  const chartData = [
    { name: 'Present', value: stats.present },
    { name: 'Absent', value: stats.absent },
  ];

  useEffect(() => {
    if (!isUserLoading) {
      if (!user) {
        router.push('/');
      } else if (user.role !== 'student') {
        router.push(`/${user.role}/dashboard`);
      }
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user || user.role !== 'student') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex-1 overflow-y-auto pb-20">
        <div className="flex flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
          <Card className="animate-slideUpAndFade">
            <CardHeader>
              <CardTitle>Attendance Overview</CardTitle>
              <CardDescription>
                Your attendance summary so far.
              </CardDescription>
            </CardHeader>
            <CardContent>
             {isAttendanceLoading ? (
                 <div className="flex flex-col items-center">
                    <Skeleton className="h-48 w-48 rounded-full" />
                    <Skeleton className="h-10 w-32 mt-4" />
                </div>
             ) : (
                <>
                    <div className="h-48 w-full">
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
                        </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-4 text-center text-2xl font-bold">
                        {stats.percentage}% Present
                    </div>
                     <p className="text-sm text-center text-muted-foreground">({stats.present} of {stats.total} classes)</p>
                </>
             )}
            </CardContent>
          </Card>
           <Card className="animate-slideUpAndFade" style={{animationDelay: '150ms'}}>
            <CardHeader>
              <CardTitle>Welcome, {user.displayName || 'Student'}!</CardTitle>
              <CardDescription>
                Here are some quick actions to get you started.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
