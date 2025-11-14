'use client';

import { useMemo, useState } from 'react';
import { useUser, useFirestore, useCollection, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, orderBy, doc, writeBatch } from 'firebase/firestore';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface Justification {
    id: string;
    justificationId: string;
    attendanceRecordId: string;
    studentId: string;
    classSession: {
        subject: string;
        courseCode: string;
    };
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    submittedAt: {
        seconds: number;
        nanoseconds: number;
    };
}

interface User {
    id: string;
    name: string;
}

function PageLoadingSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8">
                 <Card><CardHeader><Skeleton className="h-8 w-48" /></CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                    </CardContent>
                 </Card>
            </main>
            <BottomNavigation />
        </div>
    )
}

export default function FacultyJustificationsPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    
    const justificationsQuery = useMemo(() => {
        if (!user || !firestore) return null;
        return query(
            collection(firestore, 'justifications'),
            where('facultyId', '==', user.uid),
            where('status', '==', 'pending'),
            orderBy('submittedAt', 'desc')
        );
    }, [user, firestore]);
    const { data: justifications, isLoading } = useCollection<Justification>(justificationsQuery);
    
    const { data: users, isLoading: areUsersLoading } = useCollection<User>(
        useMemo(() => firestore ? collection(firestore, 'users') : null, [firestore])
    );

    const studentNameMap = useMemo(() => {
        if (!users) return new Map();
        return new Map(users.map(u => [u.id, u.name]));
    }, [users]);

    const handleReview = async (justification: Justification, newStatus: 'approved' | 'rejected') => {
        if (!firestore) return;

        toast.info(`Updating status to ${newStatus}...`);

        try {
            const batch = writeBatch(firestore);

            // 1. Update the justification document itself
            const justificationRef = doc(firestore, 'justifications', justification.id);
            batch.update(justificationRef, { 
                status: newStatus,
                reviewedAt: new Date().toISOString(),
                reviewedBy: user?.uid,
            });

            // 2. If approved, update the original attendance record's status to 'excused'
            if (newStatus === 'approved') {
                const attendanceRecordRef = doc(firestore, 'attendance', justification.attendanceRecordId);
                batch.update(attendanceRecordRef, { status: 'excused' });
            }

            await batch.commit();
            toast.success(`Request has been ${newStatus}.`);
        } catch (error) {
            console.error("Error reviewing justification:", error);
            toast.error("Failed to update status.");
        }
    };


    if (isLoading || areUsersLoading || !user) {
        return <PageLoadingSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Card className="shadow-md">
                    <CardHeader>
                        <CardTitle>Absence Justification Requests</CardTitle>
                        <CardDescription>Review and respond to student requests to excuse an absence.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {justifications && justifications.length > 0 ? (
                            justifications.map(just => (
                                <div key={just.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border p-4 gap-4">
                                    <div className="flex-grow">
                                        <p className="font-semibold">{just.classSession.subject}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Student: {studentNameMap.get(just.studentId) || 'Loading...'} - Submitted on {new Date(just.submittedAt.seconds * 1000).toLocaleDateString()}
                                        </p>
                                         <p className="text-sm mt-2 p-2 bg-muted rounded-md italic">
                                            &ldquo;{just.reason}&rdquo;
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        <Button size="sm" variant="outline" className="bg-green-50 hover:bg-green-100 text-green-700 border-green-200" onClick={() => handleReview(just, 'approved')}>Approve</Button>
                                        <Button size="sm" variant="outline" className="bg-red-50 hover:bg-red-100 text-red-700 border-red-200" onClick={() => handleReview(just, 'rejected')}>Reject</Button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="text-center text-muted-foreground py-8">No pending justification requests.</p>
                        )}
                    </CardContent>
                 </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}
