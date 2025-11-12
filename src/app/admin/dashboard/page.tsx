'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Map, Users, BarChart3, CalendarDays } from 'lucide-react';
import Header from '@/components/Header';

export default function AdminDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const [loggingOut, setLoggingOut] = useState(false);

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
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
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
               <Link href="/admin/geofencing" passHref>
                <Button className="mt-4">Manage Geofences</Button>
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
              <Link href="/admin/users" passHref>
                <Button className="mt-4">Manage Users</Button>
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
              <Link href="/admin/timetable" passHref>
                <Button className="mt-4">Manage Timetable</Button>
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
                View campus-wide attendance statistics. (Coming Soon)
              </CardDescription>
              <Button className="mt-4" disabled>View Analytics</Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
