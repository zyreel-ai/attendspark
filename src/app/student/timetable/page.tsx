'use client';

import { useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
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
    archived?: boolean;
}

function PageLoadingSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8">
                 <div className="flex flex-col gap-4">
                    <Card className="shadow-xl">
                        <CardHeader>
                            <Skeleton className="h-8 w-48" />
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                            <Skeleton className="h-24 w-full" />
                            <Skeleton className="h-24 w-full" />
                            <Skeleton className="h-24 w-full" />
                            <Skeleton className="h-24 w-full" />
                        </CardContent>
                    </Card>
                </div>
            </main>
            <BottomNavigation />
        </div>
    )
}

export default function StudentTimetablePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

     const classesQuery = useMemo(() => {
        if (!firestore) return null;
        // In a real app, you would query classes based on student enrollment.
        // For this demo, we fetch all non-archived classes to show a full schedule.
        return query(collection(firestore, 'classes'), where('archived', '!=', true));
    }, [firestore]);
    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/login');
        } else if (user && user.role !== 'student') {
            router.push(`/${user.role}/dashboard`);
        }
    }, [user, isUserLoading, router]);

    if (isUserLoading || !user || isClassesLoading) {
        return <PageLoadingSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <div className="flex flex-col gap-4">
                    <Card className="shadow-xl">
                        <CardHeader>
                            <CardTitle>Weekly Timetable</CardTitle>
                        </CardHeader>
                        <CardContent className="flex-grow flex flex-col">
                        <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        {classes && classes.length > 0 ? (
                            classes.map(c => (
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
                            ))
                            ) : (
                                <p className="col-span-1 md:col-span-2 text-center text-muted-foreground py-8">No classes are scheduled for this week.</p>
                            )}
                        </div>
                        </CardContent>
                    </Card>
                </div>
            </main>
            <BottomNavigation />
        </div>
    );
}
