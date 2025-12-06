'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, getFunctions, httpsCallable } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Banknote, CheckCircle, Clock, XCircle, Loader2, FileText } from 'lucide-react';
import { toast } from 'sonner';
import BottomNavigation from '@/components/BottomNavigation';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

declare global {
    interface Window {
        Razorpay: any;
    }
}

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

function InvoiceCard({ invoice, planTitle, user }: { invoice: FeeInvoice, planTitle: string, user: any }) {
    const [isPaying, setIsPaying] = useState(false);
    const router = useRouter();

    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    }

    const handlePayNow = async () => {
        setIsPaying(true);
        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded) {
            toast.error("Could not load payment gateway. Please check your connection.");
            setIsPaying(false);
            return;
        }

        try {
            const functions = getFunctions();
            const createRazorpayOrder = httpsCallable(functions, 'createRazorpayOrder');
            const amountToPay = invoice.amountDue - invoice.amountPaid;
            
            const result: any = await createRazorpayOrder({ invoiceId: invoice.id, amount: amountToPay });
            const { orderId, keyId } = result.data;
            
            const options = {
                key: keyId,
                amount: amountToPay * 100,
                currency: "INR",
                name: "AttendSpark Fees",
                description: `Payment for ${planTitle}`,
                order_id: orderId,
                handler: async function (response: any) {
                    localStorage.setItem('paymentStatusRedirect', JSON.stringify({ message: "Verifying payment...", status: 'processing' }));
                    router.push('/student/attendance/status');
                    
                    const verifyPaymentSignature = httpsCallable(functions, 'verifyPaymentSignature');
                    
                    try {
                        const verificationResult: any = await verifyPaymentSignature({
                            order_id: response.razorpay_order_id,
                            payment_id: response.razorpay_payment_id,
                            signature: response.razorpay_signature,
                        });
                        
                        // While webhook is the source of truth, we can update the client on successful verification
                        if (verificationResult.data.status === 'success') {
                           // The status page will handle the "processing" state until webhook confirms.
                        } else {
                            localStorage.setItem('paymentStatusRedirect', JSON.stringify({ message: "Payment verification failed. Please check your payment history.", status: 'failure' }));
                        }
                    } catch (e) {
                         localStorage.setItem('paymentStatusRedirect', JSON.stringify({ message: "An error occurred during verification.", status: 'failure' }));
                    }
                },
                prefill: {
                    name: user.displayName || 'Student',
                    email: user.email || '',
                    contact: user.phoneNumber || ''
                },
                notes: {
                    invoiceId: invoice.id,
                    studentId: user.uid,
                },
                theme: {
                    color: "#3498DB"
                }
            };
            const rzp = new window.Razorpay(options);
            rzp.on('payment.failed', function (response: any) {
                toast.error("Payment Failed", { description: response.error.description });
                setIsPaying(false);
            });
            rzp.open();
            // We don't set isPaying to false here because the modal is now open.
            // If the user closes it, there's no event, but re-clicking will work.

        } catch (error: any) {
            console.error("Payment initiation failed:", error);
            toast.error("Payment Error", { description: error.message || "Could not connect to payment gateway." });
            setIsPaying(false);
        }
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
                    <Button className="w-full" onClick={handlePayNow} disabled={isPaying}>
                        {isPaying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Banknote className="mr-2 h-4 w-4" />}
                        {isPaying ? 'Processing...' : `Pay Now (₹${new Intl.NumberFormat('en-IN').format(invoice.amountDue - invoice.amountPaid)})`}
                    </Button>
                )}
                 {invoice.status === 'paid' && (
                    <Button className="w-full" variant="outline" disabled>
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
    const { user, isUserLoading } = useUser();

    const invoicesQuery = useMemoFirebase(() => firestore && user ? query(collection(firestore, 'fee_invoices'), where('studentId', '==', user.uid), orderBy('dueDate', 'desc')) : null, [firestore, user]);
    const { data: invoices, isLoading: isLoadingInvoices } = useCollection<FeeInvoice>(invoicesQuery);
    
    const feePlansQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'fees_plans')) : null, [firestore]);
    const { data: feePlans, isLoading: isLoadingPlans } = useCollection<FeePlan>(feePlansQuery);
    
    const planMap = useMemo(() => new Map(feePlans?.map(p => [p.id, p.title])), [feePlans]);

    const isLoading = isLoadingInvoices || isLoadingPlans || isUserLoading;

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <div className="flex items-center justify-between mb-4">
                    <Button variant="outline" size="sm" onClick={() => router.push('/student/dashboard')}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Dashboard
                    </Button>
                     <Button variant="secondary" size="sm" asChild>
                        <Link href="/student/fees/adjustments">
                            <FileText className="mr-2 h-4 w-4" />
                            Request Adjustment
                        </Link>
                    </Button>
                </div>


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
                    {!isLoading && user && invoices?.map(invoice => (
                        <InvoiceCard key={invoice.id} invoice={invoice} planTitle={planMap.get(invoice.planId) || 'Fee Invoice'} user={user} />
                    ))}
                </div>
            </main>
            <BottomNavigation />
        </div>
    );
}
