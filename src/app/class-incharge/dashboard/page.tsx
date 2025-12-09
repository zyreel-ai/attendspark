'use client';
import { useState, useMemo } from 'react';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Check, X, Clock, UserCheck } from 'lucide-react';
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
}

interface UserProfile {
    id: string;
    role: string;
    designation: string;
    // Assuming a class incharge is tied to a specific class
    year?: string;
    section?: string;
    department?: string;
}

export default function ClassInchargeDashboard() {
    const { user } = useUser();
    const firestore = useFirestore();

    const profileQuery = useMemoFirebase(() => firestore && user ? query(collection(firestore, 'users'), where('__name__', '==', user.uid)) : null, [firestore, user]);
    const { data: profile, isLoading: profileLoading } = useCollection<UserProfile>(profileQuery);
    const inchargeProfile = useMemo(() => profile?.[0], [profile]);

    const sessionsQuery = useMemoFirebase(() => {
        if (!inchargeProfile) return null;
        return query(
            collection(firestore, 'attendance_sessions'),
            where('department', '==', inchargeProfile.department),
            where('year', '==', inchargeProfile.year),
            where('section', '==', inchargeProfile.section),
            where('status', '==', 'closed'),
            orderBy('issuedAt', 'desc')
        );
    }, [firestore, inchargeProfile]);
    const { data: sessions, isLoading: sessionsLoading } = useCollection<AttendanceSession>(sessionsQuery);

    const handleAction = (sessionId: string, action: 'approve' | 'reject') => {
        toast.info(`Marking session ${action === 'approve' ? 'approved' : 'rejected'}...`);
        // In a real app, you would call a cloud function to securely update this.
        // updateDocumentNonBlocking(doc(firestore, 'attendance_sessions', sessionId), { status: action === 'approve' ? 'approved_by_incharge' : 'rejected_by_incharge' });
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
                                    <Button variant="outline" onClick={() => handleAction(session.id, 'reject')}><X className="mr-2 h-4 w-4" /> Reject</Button>
                                    <Button onClick={() => handleAction(session.id, 'approve')}><Check className="mr-2 h-4 w-4" /> Approve</Button>
                                </div>
                            </Card>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
