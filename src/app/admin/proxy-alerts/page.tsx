
'use client';
import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, doc, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Settings, Check, X, Shield, MoreVertical, User, UserX, MessageSquare, Ban } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

interface ProxyAlert {
    id: string;
    studentId: string;
    sessionId: string;
    timestamp: { toDate: () => Date };
    reason: string;
    level: 'Low' | 'Medium' | 'Critical';
    status: 'pending' | 'approved' | 'denied' | 'device_blocked' | 'account_suspended';
    studentName?: string;
    sessionInfo?: {
        subject: string;
        courseCode: string;
    }
}

interface User {
    id: string;
    name: string;
}

const levelVariant: Record<ProxyAlert['level'], 'default' | 'secondary' | 'destructive'> = {
    'Low': 'default',
    'Medium': 'secondary',
    'Critical': 'destructive'
};

const statusVariant: Record<ProxyAlert['status'], 'default' | 'secondary' | 'destructive' | 'outline'> = {
    'pending': 'outline',
    'approved': 'default',
    'denied': 'destructive',
    'device_blocked': 'destructive',
    'account_suspended': 'destructive'
}

const AlertCard = ({ alert, onUpdate }: { alert: ProxyAlert; onUpdate: (id: string, data: Partial<ProxyAlert>) => void }) => {
    
    const handleAction = (action: 'approve' | 'deny' | 'block-device' | 'suspend-account' | 'add-remark') => {
        switch (action) {
            case 'approve':
                onUpdate(alert.id, { status: 'approved' });
                toast.success(`Approved attendance for ${alert.studentName}.`);
                break;
            case 'deny':
                onUpdate(alert.id, { status: 'denied' });
                toast.error(`Denied attendance for ${alert.studentName}.`);
                break;
            case 'block-device':
                 onUpdate(alert.id, { status: 'device_blocked' });
                 toast.warning(`Device for ${alert.studentName} has been blocked.`);
                break;
             case 'suspend-account':
                 onUpdate(alert.id, { status: 'account_suspended' });
                 toast.warning(`Account for ${alert.studentName} has been suspended.`);
                break;
            case 'add-remark':
                // In a real app, this would open a dialog
                toast.info("Add remark functionality not implemented in demo.");
                break;
        }
    }
    
    const isActionable = alert.status === 'pending';

    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between">
                <div>
                    <CardTitle className="text-lg">{alert.reason}</CardTitle>
                    <CardDescription>{alert.studentName} in {alert.sessionInfo?.subject || 'N/A'}</CardDescription>
                </div>
                <Badge variant={levelVariant[alert.level]}>{alert.level}</Badge>
            </CardHeader>
            <CardContent>
                <div className="flex items-center text-sm text-muted-foreground">
                    <User className="mr-2 h-4 w-4" />
                    <span>Student ID: {alert.studentId}</span>
                </div>
                 <div className="flex items-center text-sm text-muted-foreground mt-1">
                    <span>Session: {alert.sessionInfo?.courseCode || alert.sessionId} on {alert.timestamp?.toDate().toLocaleDateString()}</span>
                </div>
            </CardContent>
            <CardFooter className="flex justify-between items-center">
                 <Badge variant={statusVariant[alert.status]}>
                    Status: {alert.status.replace('_', ' ')}
                </Badge>

                {isActionable && (
                     <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleAction('approve')}><Check className="h-4 w-4 mr-2" />Approve</Button>
                        <Button size="sm" variant="destructive" onClick={() => handleAction('deny')}><X className="h-4 w-4 mr-2" />Deny</Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleAction('block-device')}><Ban className="mr-2 h-4 w-4" />Block Device</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleAction('suspend-account')} className="text-red-500"><UserX className="mr-2 h-4 w-4" />Suspend Account</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleAction('add-remark')}><MessageSquare className="mr-2 h-4 w-4" />Add Remark</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                )}
            </CardFooter>
        </Card>
    )
}


export default function ProxyAlertsPage() {
    const router = useRouter();
    const firestore = useFirestore();

    const alertsQuery = useMemo(() => firestore ? query(collection(firestore, 'Proxy_Alerts'), orderBy('timestamp', 'desc')) : null, [firestore]);
    const { data: alerts, isLoading: isAlertsLoading } = useCollection<ProxyAlert>(alertsQuery);

    const usersQuery = useMemo(() => firestore ? collection(firestore, 'users') : null, [firestore]);
    const { data: users, isLoading: isUsersLoading } = useCollection<User>(usersQuery);

    const userMap = useMemo(() => {
        if (!users) return new Map();
        return new Map(users.map(u => [u.id, u.name]));
    }, [users]);
    
    const enrichedAlerts = useMemo(() => {
        return alerts?.map(alert => ({
            ...alert,
            studentName: userMap.get(alert.studentId) || 'Unknown Student'
        })) || [];
    }, [alerts, userMap]);

    const handleUpdateAlert = (id: string, data: Partial<ProxyAlert>) => {
        if (!firestore) return;
        const alertDocRef = doc(firestore, 'Proxy_Alerts', id);
        updateDocumentNonBlocking(alertDocRef, data);
    }
    
    const isLoading = isAlertsLoading || isUsersLoading;

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
                <div className="flex items-center justify-between">
                    <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard')} className="w-fit">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Dashboard
                    </Button>
                     <Button variant="outline" size="sm" onClick={() => router.push('/admin/anti-proxy')}>
                        <Settings className="mr-2 h-4 w-4" />
                        Configure Engine
                    </Button>
                </div>
                
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <Shield className="h-6 w-6" />
                            <CardTitle className="text-xl">Proxy Alerts Panel</CardTitle>
                        </div>
                        <CardDescription>
                            Review and act on suspicious activities detected by the anti-proxy engine.
                        </CardDescription>
                    </CardHeader>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {isLoading && Array.from({length: 6}).map((_, i) => (
                        <Card key={i}>
                            <CardHeader><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-1/2 mt-2" /></CardHeader>
                            <CardContent><Skeleton className="h-8 w-full" /></CardContent>
                            <CardFooter><Skeleton className="h-10 w-full" /></CardFooter>
                        </Card>
                    ))}
                    {!isLoading && enrichedAlerts.length === 0 && (
                        <div className="lg:col-span-3 text-center text-muted-foreground py-16">
                            No proxy alerts found. The system is clean.
                        </div>
                    )}
                    {!isLoading && enrichedAlerts.map(alert => (
                        <AlertCard key={alert.id} alert={alert} onUpdate={handleUpdateAlert} />
                    ))}
                </div>
            </main>
        </div>
    );
}
