'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useCollection } from '@/firebase';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, BarChart3, CalendarDays, User as UserIcon, GraduationCap } from 'lucide-react';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import WelcomeCard from '@/components/WelcomeCard';
import { Skeleton } from '@/components/ui/skeleton';
import { collection } from 'firebase/firestore';

function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex-1 p-4 md:p-6">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-36 w-full" />
           <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  
  // These are campus-wide queries, so guests can view the results.
  const usersQuery = useMemo(() => firestore ? collection(firestore, 'users') : null, [firestore]);
  const classesQuery = useMemo(() => firestore ? collection(firestore, 'classes') : null, [firestore]);
  
  const { data: users, isLoading: isUsersLoading } = useCollection(usersQuery);
  const { data: classes, isLoading: isClassesLoading } = useCollection(classesQuery);

  const studentCount = useMemo(() => users?.filter(u => u.role === 'student').length || 0, [users]);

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
    // If a user has a role, but it's not admin, redirect them.
    // Guests (anonymous users) have no role, so this condition is false for them.
    if (user.role && user.role !== 'admin') {
      router.push(`/${user.role}/dashboard`);
    }
  }, [user, isUserLoading, router]);


  if (isUserLoading || !user || isUsersLoading || isClassesLoading) {
    return <DashboardSkeleton />;
  }

  // Final check to ensure only correct role or guests see the page
  if (user.role && user.role !== 'admin') {
    return <DashboardSkeleton />;
  }


  return (
    <div className="flex min-h-screen w-full flex-col">
       <Header />
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-6 animate-fadeIn">
        <div className="flex flex-col gap-4">
        <WelcomeCard userName={user.displayName} userRole={user.role || 'admin'} />
        
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{users?.length || 0}</div>
              </CardContent>
          </Card>
           <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                  <GraduationCap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{studentCount}</div>
              </CardContent>
          </Card>
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Active Classes</CardTitle>
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{classes?.length || 0}</div>
              </CardContent>
          </Card>
        </div>

         <div className="text-center my-4">
            <CardDescription>
                Manage user roles, class schedules, and view overall attendance data.
            </CardDescription>
         </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/admin/users" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '100ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">User Management</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>
                  Oversee and assign roles to users.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/timetable" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '200ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">Class Timetable</CardTitle>
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>
                  Create and manage the weekly class schedule.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
           <Link href="/admin/analytics" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '300ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">Attendance Analytics</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>
                  View campus-wide attendance statistics.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/profile" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '400ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">My Profile</CardTitle>
                <UserIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>
                  View and edit your profile information.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
        </div>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
