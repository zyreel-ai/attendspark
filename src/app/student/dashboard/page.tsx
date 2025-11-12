'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Header } from '@/components/Header';

const attendanceData = [
  { name: 'Present', value: 72 },
  { name: 'Absent', value: 28 },
];
const COLORS = ['#4CAF50', '#F44336'];

export default function StudentDashboard() {
  const auth = useAuth();
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  const handleLogout = () => {
    auth.signOut().then(() => {
      router.push('/');
    });
  };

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
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
          <Card className="flex flex-col">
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
          <Card>
            <CardHeader>
              <CardTitle>Attendance Overview</CardTitle>
              <CardDescription>
                Your attendance summary so far.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={attendanceData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {attendanceData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 text-center text-2xl font-bold">
                {attendanceData[0].value}% Present
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
