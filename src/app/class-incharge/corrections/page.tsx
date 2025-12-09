
'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Check, X, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

// Mock data for demonstration
const mockCorrections = [
    { id: 1, studentName: 'Rohan Sharma', studentId: '21CS088', subject: 'Data Structures', date: '2024-08-05', reason: 'Was present but marked absent due to a network issue.', status: 'pending', hasProof: true },
    { id: 2, studentName: 'Priya Singh', studentId: '22EC012', subject: 'Digital Logic Design', date: '2024-08-04', reason: 'Forgot my phone, faculty can confirm my presence.', status: 'pending', hasProof: false },
];

export default function AttendanceCorrectionsPage() {
    
    const [requests, setRequests] = useState(mockCorrections);

    const handleAction = (requestId: number, action: 'approve' | 'reject') => {
        setRequests(prev => prev.filter(r => r.id !== requestId));
        toast.success(`Request #${requestId} has been ${action}d.`);
    };

    const isLoading = false; // Replace with actual loading state

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <Card>
                <CardHeader>
                    <CardTitle>Attendance Correction Requests</CardTitle>
                    <CardDescription>Review requests from students to correct their attendance records for your class.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading && <Skeleton className="h-48 w-full" />}
                    {!isLoading && requests.length === 0 && (
                        <div className="text-center py-12 text-muted-foreground">
                            <p>No pending correction requests.</p>
                        </div>
                    )}
                    <div className="space-y-4">
                        {!isLoading && requests.map(req => (
                            <Card key={req.id} className="p-4">
                                <div className="flex flex-col sm:flex-row justify-between sm:items-start">
                                    <div>
                                        <p className="font-bold">{req.studentName} <span className="font-normal text-muted-foreground">({req.studentId})</span></p>
                                        <p className="text-sm">Subject: {req.subject}</p>
                                        <p className="text-sm text-muted-foreground">Date: {req.date}</p>
                                    </div>
                                    {req.hasProof && <Badge variant="secondary">Proof Attached</Badge>}
                                </div>
                                <p className="text-sm mt-2 p-2 bg-muted rounded-md">{req.reason}</p>
                                <div className="flex justify-end gap-2 mt-4">
                                    {req.hasProof && <Button variant="ghost" size="sm"><FileText className="mr-2 h-4 w-4" /> View Proof</Button>}
                                    <Button variant="outline" size="sm" onClick={() => handleAction(req.id, 'reject')}><X className="mr-2 h-4 w-4" /> Reject</Button>
                                    <Button size="sm" onClick={() => handleAction(req.id, 'approve')}><Check className="mr-2 h-4 w-4" /> Approve</Button>
                                </div>
                            </Card>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}

