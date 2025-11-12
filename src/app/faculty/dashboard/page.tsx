'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, CheckCheck, QrCode } from 'lucide-react';
import Link from 'next/link';
import { useUser } from '@/firebase/auth/use-user';
import { useEffect, useState } from 'react';
import { getCurrentOrNextClassForRole } from '@/lib/schedule-utils';
import type { ScheduleEntry } from '@/lib/schedule-data';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { DashboardBottomNav } from '@/components/DashboardBottomNav';
import { facultyNavItems } from '@/config/nav';
import { useIsMobile } from '@/hooks/use-mobile';


export default function FacultyDashboard() {
  const { user } = useUser();
  const isMobile = useIsMobile();
  const [
    currentClass,
    setCurrentClass,
  ] = useState<ScheduleEntry | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.facultyId) {
      const classInfo = getCurrentOrNextClassForRole(user.facultyId, 'faculty');
      setCurrentClass(classInfo);
      setIsLoading(false);
    }
  }, [user]);

  const features = [
    {
      title: 'My Schedule',
      href: '/faculty/schedule',
    },
    {
      title: 'View Attendance',
      href: '/faculty/view-attendance',
    },
    {
      title: 'Manage Courses',
      href: '/faculty/manage-courses',
    },
  ];

  return (
    <DashboardLayout title="Faculty Dashboard" allowedRoles={['faculty']}>
      <div className="flex-1 pb-16 md:pb-0">
        <div className="space-y-6">
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>Today's Classes</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <ClassSkeleton />
              ) : currentClass ? (
                <div className="space-y-4 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">{currentClass.subjectName}</h3>
                    <Badge variant={
                      currentClass.status === 'Ongoing' ? 'destructive' : 
                      currentClass.status === 'Completed' ? 'secondary' : 'default'
                    }>
                      {currentClass.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {currentClass.year} Year {currentClass.department} ({currentClass.section})
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {currentClass.startTime} - {currentClass.endTime} in Room {currentClass.room}
                  </p>
                  {currentClass.status === 'Completed' ? (
                    <div className="flex items-center justify-center rounded-md bg-muted p-3 text-sm text-muted-foreground">
                        <CheckCheck className="mr-2 h-4 w-4" />
                        Attendance for this class is complete.
                    </div>
                  ) : (
                    <Link href={`/faculty/mark-attendance?classId=${currentClass.id}`} passHref>
                        <Button className="w-full" disabled={currentClass.status !== 'Ongoing'}>
                        <QrCode className="mr-2 h-4 w-4" />
                        Generate Attendance QR
                        </Button>
                    </Link>
                  )}
                </div>
              ) : (
                <p className="py-4 text-center text-muted-foreground">
                  No upcoming classes for today.
                </p>
              )}
            </CardContent>
          </Card>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Link
                href={feature.href}
                key={feature.title}
                className="hover:no-underline"
              >
                <Card className="flex h-full transform-gpu flex-col justify-between shadow-md transition-all hover:-translate-y-1 hover:shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-end text-sm text-primary">
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>
      {isMobile && <DashboardBottomNav items={facultyNavItems} />}
    </DashboardLayout>
  );
}

function ClassSkeleton() {
    return (
        <div className="space-y-4 rounded-lg border p-4">
            <div className="flex items-center justify-between">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-6 w-20" />
            </div>
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="mt-2 h-10 w-full" />
        </div>
    )
}
