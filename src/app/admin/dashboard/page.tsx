'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Map, Users, BarChart3, CalendarDays } from 'lucide-react';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import WelcomeCard from '@/components/WelcomeCard';

export default function AdminDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading) {
      if (!user) {
        router.push('/');
      } else if (user.role !== 'admin') {
        router.push(`/${user.role}/dashboard`);
      }
    }
  }, [user, isUserLoading, router]);


  if (isUserLoading || !user || user.role !== 'admin') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
       <Header />
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8">
        <div className="flex flex-col gap-4 animate-fadeIn">
        <WelcomeCard userName={user.displayName} userRole={user.role} />
         <CardDescription>
            Manage campus locations, user roles, and view overall attendance data.
        </CardDescription>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="animate-slideUpAndFade">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Geofencing Hub
              </CardTitle>
              <Map className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <CardDescription>
                Define and manage classroom location boundaries.
              </CardDescription>
               <Link href="/admin/geofencing" className="text-sm font-medium text-primary hover:underline">
                Manage Geofences
              </Link>
            </CardContent>
          </Card>
          <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">User Management</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <CardDescription>
                Oversee and assign roles to users.
              </CardDescription>
              <Link href="/admin/users" className="text-sm font-medium text-primary hover:underline">
                Manage Users
              </Link>
            </CardContent>
          </Card>
           <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Classroom Timetable</CardTitle>
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <CardDescription>
                Create and manage the weekly class schedule.
              </CardDescription>
              <Link href="/admin/timetable" className="text-sm font-medium text-primary hover:underline">
                Manage Timetable
              </Link>
            </CardContent>
          </Card>
          <Card className="animate-slideUpAndFade" style={{animationDelay: '300ms'}}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Attendance Analytics</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <CardDescription>
                View campus-wide attendance statistics.
              </CardDescription>
              <Link href="#" className="text-sm font-medium text-primary/50 cursor-not-allowed">
                View Analytics (Soon)
              </Link>
            </CardContent>
          </Card>
        </div>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
