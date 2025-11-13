'use client';
import { useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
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
import { ArrowLeft, Eye } from 'lucide-react';
import LoadingSpinner from '@/components/LoadingSpinner';

interface ClassSession {
    id: string;
    subject: string;
    courseCode: string;
    createdAt: {
        toDate: () => Date;
    };
}

export default function SessionHistoryPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

    const sessionsQuery = useMemo(() => {
        if (!firestore || !user) return null;
        return query(
            collection(firestore, 'classSessions'), 
            where('facultyId', '==', user.uid),
            orderBy('createdAt', 'desc')
        );
    }, [firestore, user]);

    const { data: sessions, isLoading: isSessionsLoading } = useCollection<ClassSession>(sessionsQuery);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/login');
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
                 <div className="max-w-4xl mx-auto">
                    <Button variant="outline" size="sm" onClick={() => router.push('/faculty/dashboard')} className="w-fit mb-4">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Dashboard
                    </Button>
                    <Card className="animate-slideUpAndFade">
                        <CardHeader>
                            <CardTitle>Session History</CardTitle>
                            <CardDescription>
                                Review your past attendance sessions.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isSessionsLoading && (
                                <div className="space-y-4">
                                    <Skeleton className="h-16 w-full" />
                                    <Skeleton className="h-16 w-full" />
                                </div>
                            )}
                            <div className="space-y-4">
                                {sessions && sessions.length > 0 ? (
                                    sessions.map(session => (
                                        <div key={session.id} className="rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                            <div>
                                                <h3 className="font-semibold">{session.subject} ({session.courseCode})</h3>
                                                <p className="text-sm text-muted-foreground">
                                                    {session.createdAt ? session.createdAt.toDate().toLocaleString() : 'Date unavailable'}
                                                </p>
                                            </div>
                                            <Link href={`/faculty/history/${session.id}`} passHref>
                                                <Button variant="outline" size="sm">
                                                    <Eye className="mr-2 h-4 w-4" />
                                                    View Report
                                                </Button>
                                            </Link>
                                        </div>
                                    ))
                                ) : (
                                    !isSessionsLoading && <p className='text-sm text-center text-muted-foreground py-8'>You have no past sessions.</p>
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
