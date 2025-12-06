'use client';
import { useState, useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { FileEdit, Trash2, PlusCircle, AlertTriangle, Banknote } from 'lucide-react';

interface AuditLog {
    id: string;
    action: 'timetable_created' | 'timetable_updated' | 'timetable_deleted' | 'message_created' | 'payment.captured';
    actorId: string;
    createdAt: { toDate: () => Date };
    meta: {
        department?: string;
        facultyName?: string;
        subject?: string;
        dayOfWeek?: string;
        startTime?: string;
        // For messages
        messageId?: string;
        // For payments
        gateway?: string;
        amount?: number;
        invoiceId?: string;
    };
    targetId: string;
    targetType: string;
}

const actionIcons = {
    timetable_created: <PlusCircle className="h-4 w-4 text-green-600" />,
    timetable_updated: <FileEdit className="h-4 w-4 text-blue-600" />,
    timetable_deleted: <Trash2 className="h-4 w-4 text-red-600" />,
    message_created: <PlusCircle className="h-4 w-4 text-blue-600" />,
    'payment.captured': <Banknote className="h-4 w-4 text-green-600" />,
    default: <AlertTriangle className="h-4 w-4" />,
};

const getActionDescription = (log: AuditLog): string => {
    switch (log.action) {
        case 'timetable_created':
            return `New class "${log.meta.subject}" for ${log.meta.department} was created.`;
        case 'timetable_updated':
            return `Class "${log.meta.subject}" for ${log.meta.department} was updated.`;
        case 'timetable_deleted':
            return `A class for ${log.meta.department} (ID: ${log.targetId.substring(0,6)}...) was deleted.`;
        case 'message_created':
             return `A new message was sent in room ${log.targetId.substring(0,6)}...`;
        case 'payment.captured':
            return `Payment of ₹${log.meta.amount} via ${log.meta.gateway} for invoice ${log.meta.invoiceId?.substring(0,8)}...`;
        default:
            return `An action of type "${log.action}" was performed.`;
    }
}


export default function AuditLogPage() {
    const firestore = useFirestore();
    const auditLogQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'audit_logs'), orderBy('createdAt', 'desc'));
    }, [firestore]);
    const { data: logs, isLoading } = useCollection<AuditLog>(auditLogQuery);

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <Card>
                <CardHeader>
                    <CardTitle>System Audit Log</CardTitle>
                    <CardDescription>A real-time log of all significant actions performed across the system.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Action</TableHead>
                                <TableHead>Details</TableHead>
                                <TableHead className="hidden md:table-cell">Actor ID</TableHead>
                                <TableHead className="text-right">Timestamp</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading && Array.from({length: 10}).map((_, i) => (
                                <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
                            ))}
                            {!isLoading && logs?.length === 0 && (
                                <TableRow><TableCell colSpan={4} className="h-24 text-center">No audit logs found.</TableCell></TableRow>
                            )}
                            {logs?.map(log => (
                                <TableRow key={log.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            {actionIcons[log.action] || actionIcons.default}
                                            <Badge variant="secondary" className="capitalize">{log.action.replace(/_/g, ' ')}</Badge>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <p className="font-medium">{getActionDescription(log)}</p>
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell font-mono text-xs">{log.actorId}</TableCell>
                                    <TableCell className="text-right">{log.createdAt.toDate().toLocaleString()}</TableCell>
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
