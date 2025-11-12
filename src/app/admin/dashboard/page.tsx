'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Map, Users, BarChart3, CalendarDays } from 'lucide-react';

export default function AdminDashboard() {
  const auth = useAuth();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!isUserLoading) {
      if (!user) {
        router.push('/');
      } else if (user.role !== 'admin') {
        // If user is not an admin, redirect them to their own dashboard
        router.push(`/${user.role}/dashboard`);
      }
    }
  }, [user, isUserLoading, router]);

  const handleLogout = () => {
    setLoggingOut(true);
    auth.signOut().then(() => {
      router.push('/');
    });
  };

  if (isUserLoading || !user || user.role !== 'admin') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
       <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
        <nav className="hidden flex-col gap-6 text-lg font-medium md:flex md:flex-row md:items-center md:gap-5 md:text-sm lg:gap-6">
          <div className="flex items-center gap-2 text-lg font-semibold md:text-base">
            AttendSpark Admin
          </div>
        </nav>
        <div className="flex w-full items-center gap-4 md:ml-auto md:gap-2 lg:gap-4">
          <div className="ml-auto">
             <Button onClick={handleLogout} variant="outline" disabled={loggingOut}>
              {loggingOut ? 'Logging out...' : 'Logout'}
             </Button>
          </div>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
         <CardDescription>
            Manage campus locations, user roles, and view overall attendance data.
        </CardDescription>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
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
          <Card>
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
           <Card>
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
          <Card>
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