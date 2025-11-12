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
import Header from '@/components/Header';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar, QrCode } from 'lucide-react';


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

  const classesQuery = useMemo(() => {
    if (!firestore) return null;
    // In a real app, you would query classes based on student enrollment.
    // For this demo, we fetch all classes to show a full schedule.
    return collection(firestore, 'classes');
  }, [firestore]);
  const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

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
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
        <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
          <Card className="flex flex-col animate-slideUpAndFade lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle>Weekly Schedule</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="flex-grow flex flex-col">
              {isClassesLoading ? (
                  <div className="flex-grow space-y-4 pt-2">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
              ) : (
                <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {classes?.map(c => (
                    <div key={c.id} className="flex flex-col justify-between rounded-lg border p-4 bg-card hover:bg-muted/50 transition-colors">
                      <div>
                        <h3 className="font-semibold">{c.subject}</h3>
                        <p className="text-sm text-muted-foreground">
                          {c.courseCode} | {c.facultyName}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {c.dayOfWeek}, {c.startTime} - {c.endTime}
                        </p>
                      </div>
                    </div>
                  ))}
                  {classes?.length === 0 && <p className="col-span-2 text-center text-muted-foreground">No classes are scheduled for this week.</p>}
                </div>
              )}
               <Link href="/student/attendance" passHref>
                  <Button className="mt-4 w-full">
                    <QrCode className="mr-2 h-4 w-4" />
                    Mark Attendance
                  </Button>
                </Link>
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
                     <p className="text-sm text-center text-muted-foreground">({stats.present} of {stats.total} classes)</p>
                </>
             )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
