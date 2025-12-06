'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, X, FileText, CheckSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

interface FeeAdjustment {
    id: string;
    studentId: string;
    requestType: 'Concession' | 'Installment';
    reason: string;
    status: 'Pending' | 'Approved' | 'Rejected' | 'In Progress' | 'Recommended';
    createdAt: { toDate: () => Date };
    studentName?: string; // This will be enriched
    currentApprover?: 'Dean' | 'Principal' | 'Accountant';
}

interface PublicProfile {
    id: string;
    name: string;
}


const statusColors: Record<string, string> = {
    Approved: 'bg-green-100 text-green-800 border-green-200',
    Rejected: 'bg-red-100 text-red-800 border-red-200',
    Pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    Recommended: 'bg-blue-100 text-blue-800 border-blue-200',
    'In Progress': 'bg-blue-100 text-blue-800 border-blue-200',
}

const ApprovalCard = ({ request, onAction, isProcessing }: { request: FeeAdjustment, onAction: (id: string, action: 'Recommended' | 'Rejected') => void, isProcessing: boolean }) => {
    return (
        <Card className="animate-slideUpAndFade">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-base">{request.requestType} Request</CardTitle>
                    </div>
                    <Badge className={statusColors[request.status]}>{request.status}</Badge>
                </div>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground"><strong>Student:</strong> {request.studentName || request.studentId}</p>
                <p className="text-sm mt-2"><strong>Reason:</strong> {request.reason}</p>
                 <div className="text-xs text-muted-foreground mt-4">{request.createdAt.toDate().toLocaleString()}</div>
            </CardContent>
            {request.status === 'Pending' && (
                <CardContent className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" disabled><FileText className="mr-2 h-4 w-4"/> View Documents</Button>
                    <Button variant="outline" size="sm" onClick={() => onAction(request.id, 'Rejected')} disabled={isProcessing}><X className="mr-2 h-4 w-4"/> Reject</Button>
                    <Button size="sm" onClick={() => onAction(request.id, 'Recommended')} disabled={isProcessing}><Check className="mr-2 h-4 w-4"/> Recommend</Button>
                </CardContent>
            )}
        </Card>
    )
}

export default function DeanApprovalsPage() {
    const firestore = useFirestore();
    const [processingId, setProcessingId] = useState<string | null>(null);

    const requestsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        // The Dean sees requests that are pending their approval.
        return query(collection(firestore, 'fee_adjustments'), where('status', '==', 'Pending'), where('currentApprover', '==', 'Dean'));
    }, [firestore]);
    const { data: requests, isLoading: requestsLoading } = useCollection<FeeAdjustment>(requestsQuery);

    const studentIds = useMemo(() => requests ? [...new Set(requests.map(a => a.studentId))] : [], [requests]);
    
    // Using a separate query to fetch student names based on IDs
    const studentsQuery = useMemoFirebase(() => {
        if (!firestore || studentIds.length === 0) return null;
        return query(collection(firestore, 'public_profiles'), where('__name__', 'in', studentIds));
    }, [firestore, studentIds]);
    const { data: students, isLoading: studentsLoading } = useCollection<PublicProfile>(studentsQuery);

    const studentMap = useMemo(() => new Map(students?.map(s => [s.id, s.name]) || []), [students]);

    const enrichedRequests = useMemo(() => {
        return requests?.map(request => ({
            ...request,
            studentName: studentMap.get(request.studentId) || 'Unknown Student'
        })) || [];
    }, [requests, studentMap]);


    const handleAction = (id: string, action: 'Recommended' | 'Rejected') => {
        if (!firestore) return;
        setProcessingId(id);
        const requestDocRef = doc(firestore, 'fee_adjustments', id);
        
        const updateData: Partial<FeeAdjustment> = {
            status: action,
            // If recommended, escalate to the Principal. If rejected, it stays with Dean as the final actor.
            currentApprover: action === 'Recommended' ? 'Principal' : 'Dean', 
        };

        updateDocumentNonBlocking(requestDocRef, updateData).then(() => {
            toast.success(`Request has been ${action}. It will now be forwarded for further review if required.`);
        }).catch((err) => {
            toast.error("Failed to update request.");
            console.error(err);
        }).finally(() => {
            setProcessingId(null);
        });
    }

    const isLoading = requestsLoading || (studentIds.length > 0 && studentsLoading);

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
             <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Fee Adjustment Approvals</h1>
                    <p className="text-muted-foreground">Review and recommend or reject fee concession and installment requests from students.</p>
                </div>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Pending My Recommendation ({enrichedRequests.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {isLoading && Array.from({length:3}).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
                    {!isLoading && enrichedRequests.length > 0 ? (
                        enrichedRequests.map(req => <ApprovalCard key={req.id} request={req} onAction={handleAction} isProcessing={processingId === req.id} />)
                    ) : (
                       !isLoading && <div className="text-center py-16 text-muted-foreground">
                            <CheckSquare className="h-12 w-12 mx-auto mb-4" />
                            <p>No pending fee adjustment requests for your review.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
