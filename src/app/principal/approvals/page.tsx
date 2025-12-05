'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Check, X, FileText, CheckSquare, XSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

// Mock Data
const approvalRequests = [
    { id: 1, type: 'Attendance Correction', priority: 'Medium', dept: 'CSE', requestor: 'Dr. Anjali Verma', details: 'Student Mark (21CS045) was present but system marked absent due to network issue.', date: '2024-07-28' },
    { id: 2, type: 'Faculty Onboarding', priority: 'High', dept: 'ECE', requestor: 'HOD', details: 'New faculty member, Dr. Suresh, needs system access.', date: '2024-07-28' },
    { id: 3, type: 'Resource Request', priority: 'Low', dept: 'MECH', requestor: 'Lab Assistant', details: 'Request for 5 new multimeters for the basic electronics lab.', date: '2024-07-27' },
    { id: 4, type: 'Special Student Permission', priority: 'High', dept: 'CIVIL', requestor: 'Dean Academics', details: 'Permission for student (19CV012) to attend special workshop during class hours.', date: '2024-07-26' },
    { id: 5, type: 'Timetable Change', priority: 'Medium', dept: 'IT', requestor: 'HOD', details: 'Swap afternoon labs for 3rd Year Section B on Wednesdays.', date: '2024-07-25' },
];

type Approval = typeof approvalRequests[0];

const priorityColors: Record<string, string> = {
    High: 'bg-red-100 text-red-800 border-red-200',
    Medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    Low: 'bg-blue-100 text-blue-800 border-blue-200',
}

const ApprovalCard = ({ request, onAction }: { request: Approval, onAction: (id: number, action: 'approve' | 'reject') => void }) => {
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

export default function PrincipalApprovalsPage() {
    const [requests, setRequests] = useState(approvalRequests);
    const [typeFilter, setTypeFilter] = useState('all');
    const [priorityFilter, setPriorityFilter] = useState('all');

    const handleAction = (id: number, action: 'approve' | 'reject') => {
        setRequests(prev => prev.filter(r => r.id !== id));
        toast.success(`Request #${id} has been ${action}d.`);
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

    const filteredRequests = requests.filter(r => {
        const typeMatch = typeFilter === 'all' || r.type === typeFilter;
        const priorityMatch = priorityFilter === 'all' || r.priority === priorityFilter;
        return typeMatch && priorityMatch;
    });

    const uniqueTypes = ['all', ...new Set(approvalRequests.map(r => r.type))];
    const uniquePriorities = ['all', 'High', 'Medium', 'Low'];

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
             <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Approvals Hub</h1>
                    <p className="text-muted-foreground">Central hub for approving every type of institutional request.</p>
                </div>
            </div>
            
            <Card>
                <CardHeader className="flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="flex gap-4">
                        <Select value={typeFilter} onValueChange={setTypeFilter}>
                            <SelectTrigger className="w-full sm:w-[220px]">
                                <SelectValue placeholder="Filter by Type..." />
                            </SelectTrigger>
                            <SelectContent>
                                {uniqueTypes.map(t => <SelectItem key={t} value={t}>{t === 'all' ? 'All Types' : t}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder="Filter by Priority..." />
                            </SelectTrigger>
                            <SelectContent>
                                {uniquePriorities.map(p => <SelectItem key={p} value={p}>{p === 'all' ? 'All Priorities' : p}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                     {filteredRequests.length > 0 && (
                        <div className="flex gap-2">
                             <Button variant="outline" onClick={handleBulkApprove}><CheckSquare className="mr-2 h-4 w-4"/> Bulk Approve ({filteredRequests.length})</Button>
                             <Button variant="destructive" onClick={handleBulkReject}><XSquare className="mr-2 h-4 w-4"/> Bulk Reject</Button>
                        </div>
                    )}
                </CardHeader>
                <CardContent className="space-y-4">
                    {filteredRequests.length > 0 ? (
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
