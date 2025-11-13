'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { QrCode, CalendarDays } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import WelcomeCard from '@/components/WelcomeCard';
import LoadingSpinner from '@/components/LoadingSpinner';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
}

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function FacultyDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    // Set initial time on mount and then update every minute
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60000); 
    return () => clearInterval(timer);
  }, []);

  const currentDay = useMemo(() => now ? days[now.getDay()] : null, [now]);

  const classesQuery = useMemo(() => {
    if (!firestore || !user || !currentDay) return null;
    // Query for classes on the current day
    return query(collection(firestore, 'classes'), where('facultyId', '==', user.uid), where('dayOfWeek', '==', currentDay));
  }, [firestore, user, currentDay]);

  const { data: todaysClasses, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

  const currentClasses = useMemo(() => {
    if (!todaysClasses || !now) return [];
    
    const currentTime = now.getHours() * 60 + now.getMinutes(); // Current time in minutes from midnight

    return todaysClasses.filter(c => {
        const [startHour, startMinute] = c.startTime.split(':').map(Number);
        const [endHour, endMinute] = c.endTime.split(':').map(Number);
        const startTimeInMinutes = startHour * 60 + startMinute;
        const endTimeInMinutes = endHour * 60 + endMinute;

        return currentTime >= startTimeInMinutes && currentTime < endTimeInMinutes;
    });
  }, [todaysClasses, now]);


  useEffect(() => {
    if (!isUserLoading) {
      if (!user) {
        router.push('/login');
      } else if (user.role !== 'faculty') {
        router.push(`/${user.role}/dashboard`);
      }
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user || user.role !== 'faculty') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  const isLoading = isClassesLoading || now === null;

  return (
    <div className="flex min-h-screen w-full flex-col">
       <Header />
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8">
        <div className="flex flex-col gap-4 animate-fadeIn">
          <WelcomeCard userName={user.displayName} userRole={user.role} />
          <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Live Classes</CardTitle>
                <CardDescription>
                  Start an attendance session for any class currently in session.
                </CardDescription>
              </div>
              <CalendarDays className="h-6 w-6 text-muted-foreground" />
            </CardHeader>
             <CardContent>
                {isLoading && (
                  <div className="space-y-4">
                    <Skeleton className="h-24 w-full" />
                  </div>
                )}
                {!isLoading && currentClasses && currentClasses.length > 0 && (
                  <div className="space-y-4">
                    {currentClasses.map(c => (
                       <div key={c.id} className="rounded-lg border bg-card text-card-foreground shadow-sm p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                          <div>
                            <h3 className="font-semibold">{c.subject} ({c.courseCode})</h3>
                            <p className="text-sm text-muted-foreground">{c.dayOfWeek}, {c.startTime} - {c.endTime}</p>
                          </div>
                           <Link href={`/faculty/attendance?classId=${c.id}&subject=${encodeURIComponent(c.subject)}&courseCode=${encodeURIComponent(c.courseCode)}`} passHref>
                              <Button className="w-full sm:w-auto">
                                <QrCode className="mr-2 h-4 w-4" />
                                Start Session
                              </Button>
                          </Link>
                      </div>
                    ))}
                  </div>
                )}
                {!isLoading && currentClasses.length === 0 && (
                  <p className='text-sm text-center text-muted-foreground py-8'>You have no classes at the moment.</p>
                )}
            </CardContent>
          </Card>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
