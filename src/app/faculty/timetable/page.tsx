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
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { QrCode, Edit } from 'lucide-react';

export const dynamic = 'force-dynamic';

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
                            <Skeleton className="h-32 w-full" />
                            <Skeleton className="h-32 w-full" />
                            <Skeleton className="h-32 w-full" />
                            <Skeleton className="h-32 w-full" />
                        </CardContent>
                    </Card>
                </div>
            </main>
            <BottomNavigation />
        </div>
    )
}

export default function FacultyTimetablePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

     const classesQuery = useMemo(() => {
        if (!firestore || !user) return null;
        return query(
            collection(firestore, 'classes'), 
            where('facultyId', '==', user.uid),
            where('archived', '!=', true)
        );
    }, [firestore, user]);

    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/login');
        } else if (user && user.role !== 'faculty') {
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
                            <CardTitle>My Weekly Timetable</CardTitle>
                        </CardHeader>
                        <CardContent className="flex-grow flex flex-col">
                        
                        <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        {classes && classes.length > 0 ? (
                            classes.map(c => (
                                <div key={c.id} className="flex flex-col justify-between rounded-lg border p-4 bg-card hover:bg-muted/50 transition-colors">
                                    <div>
                                        <h3 className="font-semibold">{c.subject}</h3>
                                        <p className="text-sm text-muted-foreground">
                                        {c.courseCode}
                                        </p>
                                        <p className="text-sm text-muted-foreground mt-1">
                                        {c.dayOfWeek}, {c.startTime} - {c.endTime}
                                        </p>
                                    </div>
                                    <div className="mt-4 flex flex-col sm:flex-row justify-end gap-2">
                                        <Link href={`/faculty/manual-attendance?classId=${c.id}&subject=${encodeURIComponent(c.subject)}&courseCode=${encodeURIComponent(c.courseCode)}`} passHref>
                                            <Button size="sm" variant="outline" className="w-full sm:w-auto">
                                                <Edit className="mr-2 h-4 w-4" />
                                                Manual Entry
                                            </Button>
                                        </Link>
                                        <Link href={`/faculty/attendance?classId=${c.id}&subject=${encodeURIComponent(c.subject)}&courseCode=${encodeURIComponent(c.courseCode)}`} passHref>
                                            <Button size="sm" className="w-full sm:w-auto">
                                                <QrCode className="mr-2 h-4 w-4" />
                                                Start QR Session
                                            </Button>
                                        </Link>
                                    </div>
                                </div>
                            ))
                            ) : (
                                <p className="col-span-1 md:col-span-2 text-center text-muted-foreground py-8">No classes are scheduled for you this week.</p>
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
