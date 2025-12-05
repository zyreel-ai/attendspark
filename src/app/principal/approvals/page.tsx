
'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Check, X, FileText, CheckSquare, XSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

interface ProxyAlert {
    id: string;
    studentId: string;
    sessionId: string;
    timestamp: { toDate: () => Date };
    reason: string;
    level: 'Low' | 'Medium' | 'Critical';
    status: 'pending' | 'approved' | 'denied';
    studentName?: string;
}

const priorityColors: Record<string, string> = {
    Critical: 'bg-red-100 text-red-800 border-red-200',
    Medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    Low: 'bg-blue-100 text-blue-800 border-blue-200',
}

const ApprovalCard = ({ request, onAction }: { request: ProxyAlert, onAction: (id: string, action: 'approved' | 'denied') => void }) => {
    return (
        <Card className="animate-slideUpAndFade">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-base">{request.reason}</CardTitle>
                        <CardDescription>Student: {request.studentName || request.studentId}</CardDescription>
                    </div>
                    <Badge className={priorityColors[request.level]}>{request.level}</Badge>
                </div>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground">This alert was triggered for suspicious activity.</p>
                 <div className="text-xs text-muted-foreground mt-4">{request.timestamp.toDate().toLocaleString()}</div>
            </CardContent>
            <CardContent className="flex justify-end gap-2">
                 <Button variant="ghost" size="sm"><FileText className="mr-2 h-4 w-4"/> View Details</Button>
                 <Button variant="outline" size="sm" onClick={() => onAction(request.id, 'denied')}><X className="mr-2 h-4 w-4"/> Deny</Button>
                 <Button size="sm" onClick={() => onAction(request.id, 'approved')}><Check className="mr-2 h-4 w-4"/> Approve</Button>
            </CardContent>
        </Card>
    )
}

export default function PrincipalApprovalsPage() {
    const firestore = useFirestore();

    const [priorityFilter, setPriorityFilter] = useState('all');

    const alertsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'Proxy_Alerts'), where('status', '==', 'pending')) : null, [firestore]);
    const { data: alerts, isLoading: alertsLoading } = useCollection<ProxyAlert>(alertsQuery);

    const studentIds = useMemo(() => alerts ? [...new Set(alerts.map(a => a.studentId))] : [], [alerts]);
    const studentsQuery = useMemoFirebase(() => {
        if (!firestore || studentIds.length === 0) return null;
        return query(collection(firestore, 'public_profiles'), where('__name__', 'in', studentIds));
    }, [firestore, studentIds]);
    const { data: students, isLoading: studentsLoading } = useCollection(studentsQuery);

    const studentMap = useMemo(() => {
        if (!students) return new Map();
        return new Map(students.map(s => [s.id, s.name]));
    }, [students]);

    const enrichedAlerts = useMemo(() => {
        return alerts?.map(alert => ({
            ...alert,
            studentName: studentMap.get(alert.studentId) || 'Unknown Student'
        })) || [];
    }, [alerts, studentMap]);


    const handleAction = (id: string, action: 'approved' | 'denied') => {
        if (!firestore) return;
        const alertDocRef = doc(firestore, 'Proxy_Alerts', id);
        updateDocumentNonBlocking(alertDocRef, { status: action });
        toast.success(`Alert has been ${action}.`);
    }

    const handleBulkAction = (action: 'approved' | 'denied') => {
        if (!firestore) return;
        if(confirm(`Are you sure you want to ${action} all ${filteredRequests.length} visible requests?`)) {
            const batch = firestore.batch();
            filteredRequests.forEach(req => {
                const docRef = doc(firestore, 'Proxy_Alerts', req.id);
                batch.update(docRef, { status: action });
            });
            batch.commit();
            toast.success(`Bulk ${action} ${filteredRequests.length} requests.`);
        }
    }
    
    const filteredRequests = useMemo(() => {
        return enrichedAlerts.filter(r => {
            const priorityMatch = priorityFilter === 'all' || r.level === priorityFilter;
            return priorityMatch;
        });
    }, [enrichedAlerts, priorityFilter]);

    const isLoading = alertsLoading || (studentIds.length > 0 && studentsLoading);

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
             <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Approvals Hub</h1>
                    <p className="text-muted-foreground">Central hub for reviewing and acting on flagged activities.</p>
                </div>
            </div>
            
            <Card>
                <CardHeader className="flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="flex gap-4">
                        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder="Filter by Priority..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Priorities</SelectItem>
                                <SelectItem value="Critical">Critical</SelectItem>
                                <SelectItem value="Medium">Medium</SelectItem>
                                <SelectItem value="Low">Low</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     {!isLoading && filteredRequests.length > 0 && (
                        <div className="flex gap-2">
                             <Button variant="outline" onClick={() => handleBulkAction('approved')}><CheckSquare className="mr-2 h-4 w-4"/> Bulk Approve</Button>
                             <Button variant="destructive" onClick={() => handleBulkAction('denied')}><XSquare className="mr-2 h-4 w-4"/> Bulk Deny</Button>
                        </div>
                    )}
                </CardHeader>
                <CardContent className="space-y-4">
                    {isLoading && Array.from({length:3}).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
                    {!isLoading && filteredRequests.length > 0 ? (
                        filteredRequests.map(req => <ApprovalCard key={req.id} request={req} onAction={handleAction} />)
                    ) : (
                       !isLoading && <div className="text-center py-16 text-muted-foreground">
                            <CheckSquare className="h-12 w-12 mx-auto mb-4" />
                            <p>No pending approvals. Your inbox is clear!</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
