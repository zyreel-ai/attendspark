'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, Banknote, Landmark } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

interface FeePayment {
    id: string;
    studentId: string;
    invoiceId: string;
    amount: number;
    currency: string;
    gateway: string;
    createdAt: { toDate: () => Date };
    verified: boolean;
}

interface User {
    id: string;
    name: string;
}

export default function LedgerPage() {
    const firestore = useFirestore();

    const paymentsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'fee_payments'), orderBy('createdAt', 'desc'));
    }, [firestore]);
    const { data: payments, isLoading: paymentsLoading } = useCollection<FeePayment>(paymentsQuery);
    
    const studentIds = useMemo(() => payments ? [...new Set(payments.map(p => p.studentId))] : [], [payments]);

    const studentsQuery = useMemoFirebase(() => {
        if (!firestore || studentIds.length === 0) return null;
        // NOTE: 'in' queries are limited to 30 items in this version of the SDK.
        // For larger sets, multiple queries would be needed.
        return query(collection(firestore, 'public_profiles'), where('__name__', 'in', studentIds.slice(0, 30)));
    }, [firestore, studentIds]);
    const { data: students, isLoading: studentsLoading } = useCollection<User>(studentsQuery);
    
    const studentMap = useMemo(() => new Map(students?.map(s => [s.id, s.name]) || []), [students]);

    const isLoading = paymentsLoading || (studentIds.length > 0 && studentsLoading);

    const totalCollected = useMemo(() => payments?.reduce((acc, p) => acc + p.amount, 0) || 0, [payments]);

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Collected</CardTitle>
                        <Banknote className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(totalCollected)}</div>}</CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                        <CardTitle>Master Transaction Ledger</CardTitle>
                        <CardDescription>An immutable record of all verified payment transactions.</CardDescription>
                    </div>
                     <Button size="sm" disabled={isLoading}><Download className="mr-2 h-4 w-4"/> Export Ledger</Button>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Gateway</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
                                ))}
                                {!isLoading && payments?.length === 0 && (
                                    <TableRow><TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No payments recorded yet.</TableCell></TableRow>
                                )}
                                {!isLoading && payments?.map(p => (
                                    <TableRow key={p.id}>
                                        <TableCell>{p.createdAt.toDate().toLocaleString()}</TableCell>
                                        <TableCell>{studentMap.get(p.studentId) || p.studentId.substring(0,8)}</TableCell>
                                        <TableCell className="capitalize">{p.gateway}</TableCell>
                                        <TableCell className="text-right font-medium">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(p.amount)}</TableCell>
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
