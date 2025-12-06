'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { PlusCircle } from 'lucide-react';
import { toast } from 'sonner';

export interface FeeInvoice {
    id: string;
    studentId: string;
    planId: string;
    amountDue: number;
    amountPaid: number;
    status: 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled';
    dueDate: string;
}

export interface User {
    id: string;
    name: string;
    rollNo: string;
}

export default function InvoicesPage() {
    const firestore = useFirestore();
    
    const invoicesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'fee_invoices')) : null, [firestore]);
    const { data: invoices, isLoading: isLoadingInvoices } = useCollection<FeeInvoice>(invoicesQuery);

    const studentIds = useMemo(() => invoices ? [...new Set(invoices.map(inv => inv.studentId))] : [], [invoices]);
    
    const studentsQuery = useMemoFirebase(() => {
        if (!firestore || studentIds.length === 0) return null;
        return query(collection(firestore, 'users'), where('__name__', 'in', studentIds.slice(0, 30)));
    }, [firestore, studentIds]);
    const { data: students, isLoading: isLoadingStudents } = useCollection<User>(studentsQuery);

    const studentMap = useMemo(() => {
        if (!students) return new Map();
        return new Map(students.map(s => [s.id, s]));
    }, [students]);

    const enrichedInvoices = useMemo(() => {
        return invoices?.map(inv => ({
            ...inv,
            studentName: studentMap.get(inv.studentId)?.name || 'Unknown',
            studentRollNo: studentMap.get(inv.studentId)?.rollNo || 'N/A',
        })) || [];
    }, [invoices, studentMap]);

    const isLoading = isLoadingInvoices || (studentIds.length > 0 && isLoadingStudents);
    
    const statusVariant: Record<FeeInvoice['status'], 'default' | 'secondary' | 'destructive' | 'outline'> = {
        paid: 'default',
        partial: 'secondary',
        pending: 'outline',
        overdue: 'destructive',
        cancelled: 'destructive'
    };

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold">Fee Invoices</h1>
                        <p className="text-muted-foreground">Manage and track all generated fee invoices.</p>
                    </div>
                    <Button size="sm" onClick={() => toast.info("Bulk invoice generation would be here.")}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Bulk Generate Invoices
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>All Invoices</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Amount Due</TableHead>
                                    <TableHead>Amount Paid</TableHead>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                                ))}
                                {!isLoading && enrichedInvoices.map(invoice => (
                                    <TableRow key={invoice.id}>
                                        <TableCell>
                                            <div className="font-medium">{invoice.studentName}</div>
                                            <div className="text-sm text-muted-foreground">{invoice.studentRollNo}</div>
                                        </TableCell>
                                        <TableCell>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(invoice.amountDue)}</TableCell>
                                        <TableCell>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(invoice.amountPaid)}</TableCell>
                                        <TableCell>{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
                                        <TableCell>
                                            <Badge variant={statusVariant[invoice.status]} className="capitalize">{invoice.status}</Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                         {!isLoading && enrichedInvoices.length === 0 && (
                            <div className="text-center p-8 text-muted-foreground">No invoices found.</div>
                        )}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
