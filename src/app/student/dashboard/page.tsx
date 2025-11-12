'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Header } from '@/components/Header';
import { Skeleton } from '@/components/ui/skeleton';


const COLORS = ['#4CAF50', '#F44336'];

export default function StudentDashboard() {
  const auth = useAuth();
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
    if (!records) return { present: 0, absent: 0, percentage: 0 };
    const present = records.filter(r => r.status === 'present').length;
    const total = records.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent: total - present, percentage };
  }, [records]);

  const chartData = [
    { name: 'Present', value: stats.present },
    { name: 'Absent', value: stats.absent },
  ];

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
        <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
          <Card className="flex flex-col animate-slideUpAndFade">
            <CardHeader>
              <CardTitle>Today's Classes</CardTitle>
              <CardDescription>Your upcoming class for today.</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
              <div className="flex h-full flex-col justify-between rounded-lg border p-4">
                <div>
                  <h3 className="text-lg font-semibold">Data Structures</h3>
                  <p className="text-sm text-muted-foreground">
                    Prof. Alan Turing
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Room 404, CS Building
                  </p>
                  <p className="text-sm text-muted-foreground">
                    10:00 AM - 11:00 AM
                  </p>
                </div>
                <Link href="/student/attendance" passHref>
                  <Button className="mt-4 w-full">Mark Attendance</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
          <Card className="animate-slideUpAndFade" style={{animationDelay: '150ms'}}>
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
                </>
             )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
