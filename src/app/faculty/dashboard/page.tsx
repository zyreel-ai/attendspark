'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { QrCode, CalendarDays, BarChart3, Edit } from 'lucide-react';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import WelcomeCard from '@/components/WelcomeCard';
import { Skeleton } from '@/components/ui/skeleton';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
}

function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex-1 p-4 md:p-8">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}

export default function FacultyDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  const today = useMemo(() => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[new Date().getDay()];
  }, []);

  const todaysClassesQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(
        collection(firestore, 'classes'), 
        where('facultyId', '==', user.uid),
        where('dayOfWeek', '==', today),
        where('archived', '!=', true)
    );
  }, [firestore, user, today]);

  const { data: todaysClasses, isLoading: areClassesLoading } = useCollection<Class>(todaysClassesQuery);

  useEffect(() => {
    if (isUserLoading) {
      return; // Wait until user is loaded
    }
    if (!user) {
      router.push('/login');
      return;
    }
    if (user.status === 'incomplete') {
      router.push('/onboarding/resume');
      return;
    }
    // Only check for role after we are sure the user object is loaded and complete
    if (user.role && user.role !== 'faculty') {
      router.push(`/${user.role}/dashboard`);
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user || !user.role) {
    return <DashboardSkeleton />;
  }

  // Final check to ensure only the correct role sees the page
  if (user.role !== 'faculty') {
    return <DashboardSkeleton />;
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
       <Header />
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
        <div className="flex flex-col gap-4">
          <WelcomeCard userName={user.displayName} userRole={user.role} />

           <Card className="animate-slideUpAndFade shadow-xl" style={{animationDelay: '100ms'}}>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>Today's Schedule ({today})</CardTitle>
                        <CardDescription>
                          Quickly start attendance for your classes today.
                        </CardDescription>
                    </div>
                    <Link href="/faculty/timetable" passHref>
                        <Button variant="outline" size="sm">
                             <CalendarDays className="mr-2 h-4 w-4" />
                            Full Timetable
                        </Button>
                    </Link>
                </div>
            </CardHeader>
             <CardContent className="space-y-3">
                {areClassesLoading && <Skeleton className="h-24 w-full" />}
                {!areClassesLoading && todaysClasses && todaysClasses.length > 0 ? (
                    todaysClasses.sort((a,b) => a.startTime.localeCompare(b.startTime)).map(c => (
                         <div key={c.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg border p-4 bg-background hover:bg-muted/50 transition-colors">
                            <div>
                                <h3 className="font-semibold">{c.subject}</h3>
                                <p className="text-sm text-muted-foreground">
                                {c.courseCode}
                                </p>
                                <p className="text-sm text-muted-foreground mt-1">
                                {c.startTime} - {c.endTime}
                                </p>
                            </div>
                            <div className="mt-3 sm:mt-0 flex flex-col sm:flex-row justify-end gap-2 shrink-0">
                                <Link href={`/faculty/manual-attendance?classId=${c.id}&subject=${encodeURIComponent(c.subject)}&courseCode=${encodeURIComponent(c.courseCode)}`} passHref>
                                    <Button size="sm" variant="outline" className="w-full sm:w-auto">
                                        <Edit className="mr-2 h-4 w-4" />
                                        Manual Entry
                                    </Button>
                                </Link>
                                <Link href={`/faculty/attendance?classId=${c.id}&subject=${encodeURIComponent(c.subject)}&courseCode=${encodeURIComponent(c.courseCode)}`} passHref>
                                    <Button size="sm" className="w-full sm:w-auto">
                                        <QrCode className="mr-2 h-4 w-4" />
                                        Start QR Session
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center text-muted-foreground py-6">
                        You have no classes scheduled for today.
                    </div>
                )}
            </CardContent>
          </Card>

          <Link href="/faculty/analytics" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade shadow-xl h-full" style={{animationDelay: '200ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Attendance Overview</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <CardDescription>
                  View and analyze attendance data for your classes.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
