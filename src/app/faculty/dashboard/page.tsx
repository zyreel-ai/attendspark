'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { QrCode, CalendarDays, BarChart3, Edit, GraduationCap, BookOpen } from 'lucide-react';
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
      <main className="flex-1 p-4 md:p-6">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-36 w-full" />
           <div className="grid gap-4 sm:grid-cols-2">
               <Skeleton className="h-24 w-full" />
               <Skeleton className="h-24 w-full" />
           </div>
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

  const allMyClassesQuery = useMemo(() => {
      if (!firestore || !user) return null;
      // For guests, user.uid is the anonymous UID, which won't match any facultyId. This is expected.
      return query(
          collection(firestore, 'classes'),
          where('facultyId', '==', user.uid),
          where('archived', '!=', true)
      );
  }, [firestore, user]);

  const todaysClassesQuery = useMemo(() => {
    if (!firestore || !user) return null;
     // For guests, this will correctly return no classes.
    return query(
        collection(firestore, 'classes'), 
        where('facultyId', '==', user.uid),
        where('dayOfWeek', '==', today),
        where('archived', '!=', true)
    );
  }, [firestore, user, today]);
  
  // These queries are for campus-wide stats, which guests can see.
  const usersQuery = useMemo(() => firestore ? query(collection(firestore, 'users'), where('role', '==', 'student')) : null, [firestore]);

  const { data: allMyClasses, isLoading: areAllClassesLoading } = useCollection<Class>(allMyClassesQuery);
  const { data: todaysClasses, isLoading: areTodaysClassesLoading } = useCollection<Class>(todaysClassesQuery);
  const { data: allStudents, isLoading: areStudentsLoading } = useCollection(usersQuery);


  useEffect(() => {
    if (isUserLoading) {
      return; // Wait until user state is loaded
    }
    if (!user) {
      router.push('/login'); // No user at all
      return;
    }
    if (user.status === 'incomplete') {
      router.push('/onboarding/resume'); // Incomplete profile
      return;
    }
    // If a user has a role, but it's not faculty, redirect them.
    // Guests (anonymous users) have no role, so this condition is false for them.
    if (user.role && user.role !== 'faculty') {
      router.push(`/${user.role}/dashboard`);
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user || areAllClassesLoading || areStudentsLoading) {
    return <DashboardSkeleton />;
  }

  // Final check to ensure only correct role or guests see the page
  if (user.role && user.role !== 'faculty') {
    return <DashboardSkeleton />;
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
       <Header />
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-6 animate-fadeIn">
        <div className="flex flex-col gap-4">
          <WelcomeCard userName={user.displayName} userRole={user.role || 'faculty'} />
          
           <div className="grid gap-4 sm:grid-cols-2">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                        <CardTitle className="text-sm font-medium">My Total Classes</CardTitle>
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <div className="text-2xl font-bold">{allMyClasses?.length || 0}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                        <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                        <GraduationCap className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <div className="text-2xl font-bold">{allStudents?.length || 0}</div>
                         <p className="text-xs text-muted-foreground">(Campus-wide)</p>
                    </CardContent>
                </Card>
           </div>


           <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
            <CardHeader className="p-4 md:p-6">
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
             <CardContent className="space-y-3 p-4 pt-0 md:p-6 md:pt-0">
                {areTodaysClassesLoading && <Skeleton className="h-24 w-full" />}
                {!areTodaysClassesLoading && todaysClasses && todaysClasses.length > 0 ? (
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
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '200ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">Attendance Overview</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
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
