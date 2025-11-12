'use client';

import { useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import Header from '@/components/Header';
import { Skeleton } from '@/components/ui/skeleton';
import BottomNavigation from '@/components/BottomNavigation';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    facultyName: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
}

export default function StudentTimetablePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

     const classesQuery = useMemo(() => {
        if (!firestore) return null;
        // In a real app, you would query classes based on student enrollment.
        // For this demo, we fetch all classes to show a full schedule.
        return collection(firestore, 'classes');
    }, [firestore]);
    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/');
        } else if (user && user.role !== 'student') {
            router.push(`/${user.role}/dashboard`);
        }
    }, [user, isUserLoading, router]);

    if (isUserLoading || !user) {
        return <div className="flex min-h-screen items-center justify-center"><p>Loading...</p></div>;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20">
                 <div className="flex flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                    <Card>
                        <CardHeader>
                            <CardTitle>Weekly Timetable</CardTitle>
                        </CardHeader>
                        <CardContent className="flex-grow flex flex-col">
                        {isClassesLoading ? (
                            <div className="flex-grow space-y-4 pt-2">
                                <Skeleton className="h-16 w-full" />
                                <Skeleton className="h-16 w-full" />
                                <Skeleton className="h-16 w-full" />
                            </div>
                        ) : (
                            <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                            {classes?.map(c => (
                                <div key={c.id} className="flex flex-col justify-between rounded-lg border p-4 bg-card hover:bg-muted/50 transition-colors">
                                <div>
                                    <h3 className="font-semibold">{c.subject}</h3>
                                    <p className="text-sm text-muted-foreground">
                                    {c.courseCode} | {c.facultyName}
                                    </p>
                                    <p className="text-sm text-muted-foreground mt-1">
                                    {c.dayOfWeek}, {c.startTime} - {c.endTime}
                                    </p>
                                </div>
                                </div>
                            ))}
                            {classes?.length === 0 && <p className="col-span-2 text-center text-muted-foreground">No classes are scheduled for this week.</p>}
                            </div>
                        )}
                        </CardContent>
                    </Card>
                </div>
            </main>
            <BottomNavigation />
        </div>
    );
}
