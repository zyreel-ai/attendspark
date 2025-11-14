'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { QrCode, CalendarDays, BarChart3 } from 'lucide-react';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import WelcomeCard from '@/components/WelcomeCard';
import { Skeleton } from '@/components/ui/skeleton';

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
  const { user, isUserLoading } = useUser();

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
          <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="text-center flex-grow">
                <CardTitle>Start Attendance</CardTitle>
                <CardDescription>
                  Go to your timetable to start a QR code session for any of your classes.
                </CardDescription>
              </div>
              <CalendarDays className="h-6 w-6 text-muted-foreground ml-4" />
            </CardHeader>
             <CardContent>
                <Link href="/faculty/timetable" passHref>
                    <Button className="w-full">
                        <QrCode className="mr-2 h-4 w-4" />
                        Go to Timetable
                    </Button>
                </Link>
            </CardContent>
          </Card>
          <Link href="/faculty/analytics" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '200ms'}}>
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
