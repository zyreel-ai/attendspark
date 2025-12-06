'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ShieldAlert, UserX, AlertTriangle, Smartphone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useFirestore, useCollection, useDoc, useMemoFirebase, useUser, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

interface ProxyAlert {
    id: string;
    studentId: string;
    sessionId: string;
    reason: string;
    level: 'Low' | 'Medium' | 'Critical';
    status: 'pending' | 'approved' | 'denied';
    timestamp: { toDate: () => Date };
}

interface UserProfile {
    id: string;
    name: string;
    department?: string;
}

const severityColors: Record<string, 'destructive' | 'secondary' | 'default'> = {
    Critical: 'destructive',
    Medium: 'secondary',
    Low: 'default',
}

const alertIcons: Record<string, React.ReactNode> = {
    'Device ID Mismatch': <Smartphone className="h-5 w-5 text-red-500" />,
    'Multiple Devices': <Smartphone className="h-5 w-5 text-yellow-500" />,
    'Timestamp Anomaly': <AlertTriangle className="h-5 w-5 text-yellow-500" />,
}

export default function HODAlertsPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    
    const hodProfileQuery = useMemoFirebase(() => firestore && user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
    const { data: hodProfileData, isLoading: hodProfileLoading } = useDoc<UserProfile>(hodProfileQuery);
    const hodDepartment = hodProfileData?.department;

    // Step 1: Get all student IDs in the HOD's department.
    const studentProfilesQuery = useMemoFirebase(() => {
        if (!firestore || !hodDepartment) return null;
        return query(collection(firestore, 'public_profiles'), where('department', '==', hodDepartment), where('role', '==', 'student'));
    }, [firestore, hodDepartment]);
    const { data: studentProfiles, isLoading: profilesLoading } = useCollection<UserProfile>(studentProfilesQuery);

    const studentIdsInDept = useMemo(() => studentProfiles?.map(s => s.id) || [], [studentProfiles]);
    const studentNameMap = useMemo(() => new Map(studentProfiles?.map(s => [s.id, s.name]) || []), [studentProfiles]);

    // Step 2: Query alerts using the fetched student IDs.
    // NOTE: Firestore 'in' query is limited to 30 items per query. 
    // This could be a limitation. For this app, we'll assume departments are smaller than 30 students.
    // A more robust solution might require duplicating the 'department' field in the alert document itself.
    const alertsQuery = useMemoFirebase(() => {
        if (!firestore || studentIdsInDept.length === 0) return null;
        return query(collection(firestore, 'Proxy_Alerts'), where('studentId', 'in', studentIdsInDept.slice(0, 30)));
    }, [firestore, studentIdsInDept]);
    
    const { data: alerts, isLoading: alertsLoading } = useCollection<ProxyAlert>(alertsQuery);

    const isLoading = hodProfileLoading || profilesLoading || (studentIdsInDept.length > 0 && alertsLoading);
    
    const handleResolve = (alertId: string, resolution: 'approved' | 'denied') => {
        if (!firestore) return;
        const alertRef = doc(firestore, 'Proxy_Alerts', alertId);
        updateDocumentNonBlocking(alertRef, { status: resolution });
        toast.success(`Alert has been ${resolution}.`);
    }

    const pendingAlerts = useMemo(() => alerts?.filter(a => a.status === 'pending') || [], [alerts]);
    const criticalAlerts = useMemo(() => pendingAlerts.filter(a => a.level === 'Critical').length, [pendingAlerts]);
    const warningAlerts = useMemo(() => pendingAlerts.filter(a => a.level === 'Medium').length, [pendingAlerts]);

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Department Alerts</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Critical Alerts</CardTitle>
                        <ShieldAlert className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold text-red-600">{criticalAlerts}</div>}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Warnings</CardTitle>
                         <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold text-yellow-600">{warningAlerts}</div>}</CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Pending</CardTitle>
                    </CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold">{pendingAlerts.length}</div>}</CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Alerts Inbox</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Alert Type</TableHead>
                                    <TableHead>Person Involved</TableHead>
                                    <TableHead>Severity</TableHead>
                                    <TableHead>Timestamp</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                               {isLoading && Array.from({ length: 5 }).map((_, i) => <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-10 w-full"/></TableCell></TableRow>)}
                               {!isLoading && pendingAlerts.length === 0 && <TableRow><TableCell colSpan={5} className="h-24 text-center">No pending alerts.</TableCell></TableRow>}
                               {!isLoading && pendingAlerts.map(alert => (
                                    <TableRow key={alert.id}>
                                        <TableCell className="font-medium flex items-center gap-2">
                                            {alertIcons[alert.reason] || <AlertTriangle className="h-5 w-5"/>}
                                            {alert.reason}
                                        </TableCell>
                                        <TableCell>{studentNameMap.get(alert.studentId) || alert.studentId.substring(0, 8)}</TableCell>
                                        <TableCell><Badge variant={severityColors[alert.level]}>{alert.level}</Badge></TableCell>
                                        <TableCell>{alert.timestamp.toDate().toLocaleString()}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="outline" size="sm" onClick={() => handleResolve(alert.id, 'approved')}>Approve</Button>
                                             <Button variant="destructive" size="sm" className="ml-2" onClick={() => handleResolve(alert.id, 'denied')}>Deny</Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

        </main>
    );
}
