'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Banknote, CheckCircle, Clock, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import BottomNavigation from '@/components/BottomNavigation';
import { Badge } from '@/components/ui/badge';

interface FeeInvoice {
    id: string;
    planId: string;
    amountDue: number;
    amountPaid: number;
    status: "pending" | "partial" | "paid" | "overdue" | "cancelled";
    dueDate: string;
}

interface FeePlan {
    id: string;
    title: string;
}

const statusVariant: Record<FeeInvoice['status'], 'default' | 'destructive' | 'secondary' | 'outline'> = {
    paid: 'default',
    pending: 'secondary',
    partial: 'outline',
    overdue: 'destructive',
    cancelled: 'destructive'
};

const statusIcon = {
    paid: <CheckCircle className="h-4 w-4 mr-2" />,
    pending: <Clock className="h-4 w-4 mr-2" />,
    partial: <Clock className="h-4 w-4 mr-2" />,
    overdue: <Clock className="h-4 w-4 mr-2 text-destructive" />,
    cancelled: <XCircle className="h-4 w-4 mr-2" />,
}

function InvoiceCard({ invoice, planTitle }: { invoice: FeeInvoice, planTitle: string }) {
    const handlePayNow = () => {
        toast.info("Payment Gateway Coming Soon", {
            description: "Online payment functionality will be implemented in the next step."
        });
    }

    const isPayable = invoice.status === 'pending' || invoice.status === 'partial' || invoice.status === 'overdue';

    return (
        <Card className="animate-slideUpAndFade">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{planTitle}</CardTitle>
                        <CardDescription>Due Date: {new Date(invoice.dueDate).toLocaleDateString()}</CardDescription>
                    </div>
                    <Badge variant={statusVariant[invoice.status]} className="capitalize">{invoice.status}</Badge>
                </div>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
                <div>
                    <p className="text-sm text-muted-foreground">Amount Due</p>
                    <p className="text-lg font-bold">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(invoice.amountDue)}</p>
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">Amount Paid</p>
                    <p className="text-lg font-bold">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(invoice.amountPaid)}</p>
                </div>
            </CardContent>
            <CardContent>
                {isPayable && (
                    <Button className="w-full" onClick={handlePayNow}>
                        <Banknote className="mr-2 h-4 w-4" />
                        Pay Now (₹{new Intl.NumberFormat('en-IN').format(invoice.amountDue - invoice.amountPaid)})
                    </Button>
                )}
                 {invoice.status === 'paid' && (
                    <Button className="w-full" variant="outline">
                        Download Receipt
                    </Button>
                )}
            </CardContent>
        </Card>
    )
}

export default function StudentFeesPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user } = useUser();

    const invoicesQuery = useMemoFirebase(() => firestore && user ? query(collection(firestore, 'fee_invoices'), where('studentId', '==', user.uid), orderBy('dueDate', 'desc')) : null, [firestore, user]);
    const { data: invoices, isLoading: isLoadingInvoices } = useCollection<FeeInvoice>(invoicesQuery);
    
    const feePlansQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'fees_plans')) : null, [firestore]);
    const { data: feePlans, isLoading: isLoadingPlans } = useCollection<FeePlan>(feePlansQuery);
    
    const planMap = useMemo(() => new Map(feePlans?.map(p => [p.id, p.title])), [feePlans]);

    const isLoading = isLoadingInvoices || isLoadingPlans;

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                <Button variant="outline" size="sm" onClick={() => router.push('/student/dashboard')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>

                <div className="space-y-6">
                    {isLoading && Array.from({ length: 3 }).map((_, i) => (
                        <Card key={i} className="animate-pulse">
                            <CardHeader><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-1/2 mt-2" /></CardHeader>
                            <CardContent><Skeleton className="h-10 w-full" /></CardContent>
                        </Card>
                    ))}
                    {!isLoading && invoices?.length === 0 && (
                        <Card className="text-center p-16">
                            <CardTitle>All Clear!</CardTitle>
                            <CardDescription className="mt-2">You have no pending fee invoices.</CardDescription>
                        </Card>
                    )}
                    {!isLoading && invoices?.map(invoice => (
                        <InvoiceCard key={invoice.id} invoice={invoice} planTitle={planMap.get(invoice.planId) || 'Fee Invoice'} />
                    ))}
                </div>
            </main>
            <BottomNavigation />
        </div>
    );
}
