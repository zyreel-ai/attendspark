'use client';

import { useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import { Skeleton } from '@/components/ui/skeleton';
import BottomNavigation from '@/components/BottomNavigation';
import { QrCode } from 'lucide-react';
import LoadingSpinner from '@/components/LoadingSpinner';


interface Class {
    id: string;
    subject: string;
    courseCode: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
}

export default function FacultyTimetablePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

    const classesQuery = useMemo(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'classes'), where('facultyId', '==', user.uid));
    }, [firestore, user]);

    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/');
        } else if (user && user.role !== 'faculty') {
            router.push(`/${user.role}/dashboard`);
        }
    }, [user, isUserLoading, router]);

    if (isUserLoading || !user) {
        return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Your Weekly Schedule</CardTitle>
                            <CardDescription>
                            Start an attendance session directly from your scheduled class.
                            </CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {isClassesLoading && (
                        <div className="space-y-4">
                            <Skeleton className="h-16 w-full" />
                            <Skeleton className="h-16 w-full" />
                        </div>
                        )}
                        {classes && classes.length > 0 ? (
                        <div className="space-y-4">
                            {classes.map(c => (
                            <div key={c.id} className="rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                <div>
                                    <h3 className="font-semibold">{c.subject} ({c.courseCode})</h3>
                                    <p className="text-sm text-muted-foreground">{c.dayOfWeek}, {c.startTime} - {c.endTime}</p>
                                </div>
                                <Link href={`/faculty/attendance?classId=${c.id}&subject=${encodeURIComponent(c.subject)}&courseCode=${encodeURIComponent(c.courseCode)}`} passHref>
                                    <Button variant="outline" className="w-full sm:w-auto">
                                        <QrCode className="mr-2 h-4 w-4" />
                                        Start Session
                                    </Button>
                                </Link>
                            </div>
                            ))}
                        </div>
                        ) : (
                        !isClassesLoading && <p className='text-sm text-center text-muted-foreground py-8'>You have no classes scheduled. An administrator needs to assign them to you.</p>
                        )}
                    </CardContent>
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}
