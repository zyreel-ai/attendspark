'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth, useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PlusCircle, QrCode } from 'lucide-react';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
}

export default function FacultyDashboard() {
  const auth = useAuth();
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  const classesQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'classes'), where('facultyId', '==', user.uid));
  }, [firestore, user]);

  const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

  useEffect(() => {
    if (!isUserLoading) {
      if (!user) {
        router.push('/');
      } else if (user.role !== 'faculty') {
        router.push(`/${user.role}/dashboard`);
      }
    }
  }, [user, isUserLoading, router]);

  const handleLogout = () => {
    auth.signOut().then(() => {
      router.push('/');
    });
  };
  
  if (isUserLoading || !user || user.role !== 'faculty') {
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
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Your Weekly Schedule</CardTitle>
              <CardDescription>
                Start an attendance session directly from your scheduled class.
              </CardDescription>
            </CardHeader>
             <CardContent>
                {isClassesLoading && <p>Loading your schedule...</p>}
                {classes && classes.length > 0 ? (
                  <div className="space-y-4">
                    {classes.map(c => (
                       <div key={c.id} className="rounded-lg border p-4 flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold">{c.subject} ({c.courseCode})</h3>
                            <p className="text-sm text-muted-foreground">{c.dayOfWeek}, {c.startTime} - {c.endTime}</p>
                          </div>
                           <Link href={`/faculty/attendance?classId=${c.id}&subject=${encodeURIComponent(c.subject)}&courseCode=${encodeURIComponent(c.courseCode)}`} passHref>
                              <Button variant="outline">
                                <QrCode className="mr-2 h-4 w-4" />
                                Start Session
                              </Button>
                          </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  !isClassesLoading && <p className='text-sm text-muted-foreground'>You have no classes scheduled. An administrator needs to assign them to you.</p>
                )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}