
'use client';
import { useState, useMemo } from 'react';
import { useFirestore, useCollection, useUser, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, orderBy, doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Check, X, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import WelcomeCard from '@/components/WelcomeCard';

interface AttendanceSession {
    id: string;
    subject: string;
    facultyName: string;
    status: 'closed' | 'approved_by_incharge' | 'rejected_by_incharge';
    issuedAt: { toDate: () => Date };
    year: string;
    section: string;
    department: string;
}

interface UserProfile {
    id: string;
    role: string;
    designation: string;
    year?: string;
    section?: string;
    department?: string;
}

export default function ClassInchargeDashboard() {
    const { user } = useUser();
    const firestore = useFirestore();

    const profileQuery = useMemoFirebase(() => firestore && user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
    const { data: profile, isLoading: profileLoading } = useDoc<UserProfile>(profileQuery);
    
    const sessionsQuery = useMemoFirebase(() => {
        if (!firestore || !profile?.department || !profile.year || !profile.section) return null;
        return query(
            collection(firestore, 'sessions'),
            where('department', '==', profile.department),
            where('year', '==', profile.year),
            where('section', '==', profile.section),
            where('status', '==', 'ended'), // In-charge approves 'ended' sessions
            orderBy('issuedAt', 'desc')
        );
    }, [firestore, profile]);
    const { data: sessions, isLoading: sessionsLoading } = useCollection<AttendanceSession>(sessionsQuery);

    const handleAction = (sessionId: string, action: 'approved_by_incharge' | 'rejected_by_incharge') => {
        if (!firestore) return;
        const sessionRef = doc(firestore, 'sessions', sessionId);
        updateDocumentNonBlocking(sessionRef, { status: action });
        toast.success(`Session has been marked as ${action === 'approved_by_incharge' ? 'Approved' : 'Rejected'}.`);
    }

    const isLoading = profileLoading || sessionsLoading;

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <WelcomeCard userName={user?.displayName} userRole="admin" />
            <Card>
                <CardHeader>
                    <CardTitle>Pending Session Approvals</CardTitle>
                    <CardDescription>Review and approve attendance sessions submitted by faculty for your class.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading && <Skeleton className="h-48 w-full" />}
                    {!isLoading && sessions && sessions.length === 0 && (
                        <div className="text-center py-12 text-muted-foreground">
                            <UserCheck className="h-12 w-12 mx-auto mb-2" />
                            <p>No pending sessions for your review.</p>
                        </div>
                    )}
                    <div className="space-y-4">
                        {!isLoading && sessions?.map(session => (
                            <Card key={session.id} className="flex flex-col sm:flex-row justify-between sm:items-center p-4">
                                <div>
                                    <p className="font-bold">{session.subject}</p>
                                    <p className="text-sm text-muted-foreground">
                                        Taken by: {session.facultyName} on {session.issuedAt.toDate().toLocaleDateString()}
                                    </p>
                                </div>
                                <div className="flex gap-2 mt-4 sm:mt-0">
                                    <Button variant="outline" onClick={() => handleAction(session.id, 'rejected_by_incharge')}><X className="mr-2 h-4 w-4" /> Reject</Button>
                                    <Button onClick={() => handleAction(session.id, 'approved_by_incharge')}><Check className="mr-2 h-4 w-4" /> Approve</Button>
                                </div>
                            </Card>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
