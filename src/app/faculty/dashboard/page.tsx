'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PlusCircle, BookOpen } from 'lucide-react';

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
          <Link href="/faculty/dashboard" className="flex items-center gap-2 text-lg font-semibold md:text-base">
            AttendSpark Faculty
          </Link>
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
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle>New Session</CardTitle>
                <PlusCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <CardDescription>Start a new attendance session for any class.</CardDescription>
                <Link href="/faculty/attendance" passHref>
                  <Button className="mt-4 w-full">Start New Session</Button>
                </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle>Manage Classes</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
             <CardContent>
               <CardDescription>
                Add, edit, or remove your class listings.
              </CardDescription>
               <Link href="/faculty/classes" passHref>
                  <Button className="mt-4 w-full">Manage Classes</Button>
                </Link>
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
