'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Check, X, FileText, CheckSquare, XSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

// Represents an escalated correction or a high-level request
interface ApprovalRequest {
    id: string;
    type: 'Attendance Correction' | 'Resource Request' | 'Special Student Permission' | 'Timetable Change' | 'Course Structure Modification';
    priority: 'High' | 'Medium' | 'Low';
    dept: string;
    requestor: string;
    details: string;
    date: string; // ISO string
    status: 'pending' | 'approved' | 'rejected';
}


const priorityColors: Record<string, string> = {
    High: 'bg-red-100 text-red-800 border-red-200',
    Medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    Low: 'bg-blue-100 text-blue-800 border-blue-200',
}

const ApprovalCard = ({ request, onAction }: { request: ApprovalRequest, onAction: (id: string, action: 'approve' | 'reject') => void }) => {
    return (
        <Card className="animate-slideUpAndFade">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-base">{request.type}</CardTitle>
                        <CardDescription>From: {request.requestor} ({request.dept})</CardDescription>
                    </div>
                    <Badge className={priorityColors[request.priority]}>{request.priority}</Badge>
                </div>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground">{request.details}</p>
                 <div className="text-xs text-muted-foreground mt-4">{new Date(request.date).toLocaleDateString()}</div>
            </CardContent>
            <CardContent className="flex justify-end gap-2">
                 <Button variant="ghost" size="sm"><FileText className="mr-2 h-4 w-4"/> View Details</Button>
                 <Button variant="outline" size="sm" onClick={() => onAction(request.id, 'reject')}><X className="mr-2 h-4 w-4"/> Reject</Button>
                 <Button size="sm" onClick={() => onAction(request.id, 'approve')}><Check className="mr-2 h-4 w-4"/> Approve</Button>
            </CardContent>
        </Card>
    )
}

export default function DeanApprovalsPage() {
    const firestore = useFirestore();
    const [typeFilter, setTypeFilter] = useState('all');
    const [priorityFilter, setPriorityFilter] = useState('all');

    // In a real app, this query would be more complex, fetching from a dedicated 'approvals' collection
    // For now, we simulate by fetching users and creating mock requests.
    const mockQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'faculty')) : null, [firestore]);
    const { data: faculty, isLoading } = useCollection(mockQuery);

    const [requests, setRequests] = useState<ApprovalRequest[]>([]);
    
    // Generate mock data when faculty data loads
    useMemo(() => {
        if(faculty) {
            const mockRequests: ApprovalRequest[] = [
                { id: '1', type: 'Attendance Correction', priority: 'Medium', dept: 'CSE', requestor: faculty[0]?.name || 'Dr. Anjali Verma', details: 'Student Mark (21CS045) was present but system marked absent due to network issue.', date: new Date().toISOString(), status: 'pending' },
                { id: '2', type: 'Special Student Permission', priority: 'High', dept: 'CIVIL', requestor: 'Principal', details: 'Permission for student (19CV012) to attend special workshop during class hours.', date: new Date(Date.now() - 86400000).toISOString(), status: 'pending'},
                { id: '3', type: 'Course Structure Modification', priority: 'High', dept: 'CSE', requestor: 'HOD CSE', details: 'Proposal to add a new elective "Advanced AI" for final year.', date: new Date(Date.now() - 172800000).toISOString(), status: 'pending'},
            ];
            setRequests(mockRequests);
        }
    }, [faculty]);


    const handleAction = (id: string, action: 'approve' | 'reject') => {
        setRequests(prev => prev.filter(r => r.id !== id));
        toast.success(`Request #${id.substring(0,4)} has been ${action}d.`);
    }

    const handleBulkApprove = () => {
        if(confirm(`Are you sure you want to approve all ${filteredRequests.length} visible requests?`)) {
            const approvedIds = filteredRequests.map(r => r.id);
            setRequests(prev => prev.filter(r => !approvedIds.includes(r.id)));
            toast.success(`Bulk approved ${approvedIds.length} requests.`);
        }
    }
    const handleBulkReject = () => {
         if(confirm(`Are you sure you want to reject all ${filteredRequests.length} visible requests?`)) {
            const rejectedIds = filteredRequests.map(r => r.id);
            setRequests(prev => prev.filter(r => !rejectedIds.includes(r.id)));
            toast.warning(`Bulk rejected ${rejectedIds.length} requests.`);
        }
    }

    const filteredRequests = useMemo(() => {
        return requests.filter(r => {
            const typeMatch = typeFilter === 'all' || r.type === typeFilter;
            const priorityMatch = priorityFilter === 'all' || r.priority === priorityFilter;
            return typeMatch && priorityMatch;
        });
    }, [requests, typeFilter, priorityFilter]);

    const uniqueTypes = ['all', ...new Set(requests.map(r => r.type))];
    const uniquePriorities = ['all', 'High', 'Medium', 'Low'];

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
             <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Academic Requests Hub</h1>
                    <p className="text-muted-foreground">Central hub for approving all academic-related requests.</p>
                </div>
            </div>
            
            <Card>
                <CardHeader className="flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="flex gap-4">
                        <Select value={typeFilter} onValueChange={setTypeFilter} disabled={isLoading}>
                            <SelectTrigger className="w-full sm:w-[220px]">
                                <SelectValue placeholder="Filter by Type..." />
                            </SelectTrigger>
                            <SelectContent>
                                {uniqueTypes.map(t => <SelectItem key={t} value={t}>{t === 'all' ? 'All Types' : t}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select value={priorityFilter} onValueChange={setPriorityFilter} disabled={isLoading}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder="Filter by Priority..." />
                            </SelectTrigger>
                            <SelectContent>
                                {uniquePriorities.map(p => <SelectItem key={p} value={p}>{p === 'all' ? 'All Priorities' : p}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                     {!isLoading && filteredRequests.length > 0 && (
                        <div className="flex gap-2">
                             <Button variant="outline" onClick={handleBulkApprove}><CheckSquare className="mr-2 h-4 w-4"/> Bulk Approve ({filteredRequests.length})</Button>
                             <Button variant="destructive" onClick={handleBulkReject}><XSquare className="mr-2 h-4 w-4"/> Bulk Reject</Button>
                        </div>
                    )}
                </CardHeader>
                <CardContent className="space-y-4">
                     {isLoading && Array.from({length:3}).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
                    {!isLoading && filteredRequests.length > 0 ? (
                        filteredRequests.map(req => <ApprovalCard key={req.id} request={req} onAction={handleAction} />)
                    ) : (
                        <div className="text-center py-16 text-muted-foreground">
                            <CheckSquare className="h-12 w-12 mx-auto mb-4" />
                            <p>No pending approvals. Your inbox is clear!</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
