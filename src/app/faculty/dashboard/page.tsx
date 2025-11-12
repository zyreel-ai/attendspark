'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Header } from '@/components/Header';

export default function FacultyDashboard() {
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
       <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
        <nav className="hidden flex-col gap-6 text-lg font-medium md:flex md:flex-row md:items-center md:gap-5 md:text-sm lg:gap-6">
          <div className="flex items-center gap-2 text-lg font-semibold md:text-base">
            AttendSpark Faculty
          </div>
        </nav>
        <div className="flex w-full items-center gap-4 md:ml-auto md:gap-2 lg:gap-4">
          <div className="ml-auto">
             <Button onClick={handleLogout} variant="outline">Logout</Button>
          </div>
        </div>
      </header>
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
                    10:00 AM - 11:00 AM
                  </p>
                   <p className="text-sm text-muted-foreground">
                    Room 404, CS Building
                  </p>
                </div>
                {/* This would be dynamically generated in a real app */}
                <Link href="/faculty/attendance?classId=CS101" passHref>
                  <Button className="mt-4 w-full">Generate QR</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Past Sessions</CardTitle>
              <CardDescription>
                Review previous attendance records.
              </CardDescription>
            </CardHeader>
             <CardContent>
                <p className='text-sm text-muted-foreground'>Coming Soon</p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
