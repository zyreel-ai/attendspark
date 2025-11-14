'use client';

import { useMemo, useState } from 'react';
import { useUser, useFirestore, useCollection, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, orderBy, doc, serverTimestamp } from 'firebase/firestore';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface AttendanceRecord {
    id: string;
    studentId: string;
    sessionId: string;
    classSession: {
        classId: string;
        subject: string;
        courseCode: string;
        facultyId: string;
        facultyName: string;
        generationTimestamp: string;
    };
    markedAt: {
        seconds: number;
        nanoseconds: number;
    };
    status: 'present' | 'absent' | 'excused';
    justificationId?: string;
}

function PageLoadingSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8">
                 <Card><CardHeader><Skeleton className="h-8 w-48" /></CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                    </CardContent>
                 </Card>
            </main>
            <BottomNavigation />
        </div>
    )
}

export default function StudentHistoryPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const [justifyingRecord, setJustifyingRecord] = useState<AttendanceRecord | null>(null);
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const attendanceQuery = useMemo(() => {
        if (!user || !firestore) return null;
        return query(
            collection(firestore, 'attendance'),
            where('studentId', '==', user.uid),
            orderBy('markedAt', 'desc')
        );
    }, [user, firestore]);
    const { data: records, isLoading } = useCollection<AttendanceRecord>(attendanceQuery);

    const getStatusVariant = (status: AttendanceRecord['status']) => {
        switch (status) {
            case 'present': return 'bg-green-100 text-green-800';
            case 'absent': return 'bg-red-100 text-red-800';
            case 'excused': return 'bg-blue-100 text-blue-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };
    
    const handleJustifyClick = (record: AttendanceRecord) => {
        setJustifyingRecord(record);
    };

    const handleDialogClose = () => {
        setJustifyingRecord(null);
        setReason('');
    };

    const handleSubmitJustification = async () => {
        if (!reason || !justifyingRecord || !firestore || !user) {
            toast.error("Reason cannot be empty.");
            return;
        }

        setIsSubmitting(true);
        try {
            const justificationRef = doc(collection(firestore, 'justifications'));
            const justificationId = justificationRef.id;

            const justificationData = {
                justificationId,
                attendanceRecordId: justifyingRecord.id,
                studentId: user.uid,
                facultyId: justifyingRecord.classSession.facultyId,
                classSession: justifyingRecord.classSession,
                reason,
                status: 'pending',
                submittedAt: serverTimestamp(),
            };
            
            // Non-blocking write for the justification
            addDocumentNonBlocking(collection(firestore, 'justifications'), justificationData);

            // Update the original attendance record to link it to the justification
            const attendanceRecordRef = doc(firestore, 'attendance', justifyingRecord.id);
            updateDocumentNonBlocking(attendanceRecordRef, { justificationId });

            toast.success("Your justification has been submitted for review.");
            handleDialogClose();

        } catch (error) {
            console.error("Error submitting justification:", error);
            toast.error("Failed to submit justification.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading || !user) {
        return <PageLoadingSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Card>
                    <CardHeader>
                        <CardTitle>My Attendance History</CardTitle>
                        <CardDescription>A log of all your recorded attendance sessions.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {records && records.length > 0 ? (
                            records.map(rec => (
                                <div key={rec.id} className="flex items-center justify-between rounded-lg border p-4">
                                    <div>
                                        <p className="font-semibold">{rec.classSession.subject} ({rec.classSession.courseCode})</p>
                                        <p className="text-sm text-muted-foreground">
                                            {new Date(rec.markedAt.seconds * 1000).toLocaleDateString()} - {rec.classSession.facultyName}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <Badge className={`${getStatusVariant(rec.status)} capitalize`}>{rec.status}</Badge>
                                        {rec.status === 'absent' && !rec.justificationId && (
                                            <Button size="sm" variant="outline" onClick={() => handleJustifyClick(rec)}>Justify</Button>
                                        )}
                                        {rec.justificationId && (
                                            <Badge variant="secondary" className="text-xs">Justification Submitted</Badge>
                                        )}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="text-center text-muted-foreground py-8">No attendance records found yet.</p>
                        )}
                    </CardContent>
                 </Card>
            </main>
            <BottomNavigation />

            <Dialog open={!!justifyingRecord} onOpenChange={handleDialogClose}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Justify Absence</DialogTitle>
                        <DialogDescription>
                            Provide a reason for your absence on {justifyingRecord ? new Date(justifyingRecord.markedAt.seconds * 1000).toLocaleDateString() : ''} for {justifyingRecord?.classSession.subject}.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <Label htmlFor="reason">Reason for Absence</Label>
                        <Textarea 
                            id="reason" 
                            value={reason} 
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g., Medical emergency, family event, etc."
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={handleDialogClose} disabled={isSubmitting}>Cancel</Button>
                        <Button onClick={handleSubmitJustification} disabled={isSubmitting}>
                            {isSubmitting ? 'Submitting...' : 'Submit for Review'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}