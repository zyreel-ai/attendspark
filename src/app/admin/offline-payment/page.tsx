'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Banknote, Loader2 } from 'lucide-react';

interface FeeInvoice {
    id: string;
    studentId: string;
    amountDue: number;
    amountPaid: number;
}

interface User {
    id: string;
    name: string;
}

export default function OfflinePaymentPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    
    const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');
    const [amount, setAmount] = useState<number | ''>('');
    const [paymentMethod, setPaymentMethod] = useState<string>('');
    const [transactionId, setTransactionId] = useState<string>('');
    const [isSaving, setIsSaving] = useState(false);

    const pendingInvoicesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'fee_invoices'), where('status', 'in', ['pending', 'partial', 'overdue']));
    }, [firestore]);
    const { data: pendingInvoices, isLoading: invoicesLoading } = useCollection<FeeInvoice>(pendingInvoicesQuery);

    const studentIds = useMemo(() => pendingInvoices ? [...new Set(pendingInvoices.map(i => i.studentId))] : [], [pendingInvoices]);
    
    const studentsQuery = useMemoFirebase(() => {
        if (!firestore || studentIds.length === 0) return null;
        return query(collection(firestore, 'public_profiles'), where('__name__', 'in', studentIds.slice(0, 30)));
    }, [firestore, studentIds]);
    const { data: students, isLoading: studentsLoading } = useCollection<User>(studentsQuery);
    
    const studentMap = useMemo(() => new Map(students?.map(s => [s.id, s.name]) || []), [students]);

    const selectedInvoice = useMemo(() => {
        return pendingInvoices?.find(i => i.id === selectedInvoiceId);
    }, [selectedInvoiceId, pendingInvoices]);
    
    const isLoading = invoicesLoading || (studentIds.length > 0 && studentsLoading);

    const handleSavePayment = async () => {
        if (!firestore || !user || !selectedInvoice || !amount || !paymentMethod) {
            toast.error("Please fill all required fields.");
            return;
        }
        
        setIsSaving(true);
        try {
            const batch = writeBatch(firestore);
            const paymentId = doc(collection(firestore, 'fee_payments')).id;
            
            // 1. Create Payment Record
            const paymentRef = doc(firestore, 'fee_payments', paymentId);
            batch.set(paymentRef, {
                invoiceId: selectedInvoice.id,
                studentId: selectedInvoice.studentId,
                gateway: 'manual',
                gatewayPaymentId: transactionId || `manual_${paymentId}`,
                gatewayStatus: 'captured',
                amount: Number(amount),
                currency: 'INR',
                createdAt: serverTimestamp(),
                verified: true,
            });

            // 2. Update Invoice
            const invoiceRef = doc(firestore, 'fee_invoices', selectedInvoice.id);
            const newAmountPaid = selectedInvoice.amountPaid + Number(amount);
            const newStatus = newAmountPaid >= selectedInvoice.amountDue ? 'paid' : 'partial';
            batch.update(invoiceRef, { amountPaid: newAmountPaid, status: newStatus });
            
            // 3. Create Receipt
            const receiptRef = doc(collection(firestore, 'fee_receipts'));
             batch.set(receiptRef, {
                paymentId: paymentId,
                invoiceId: selectedInvoice.id,
                studentId: selectedInvoice.studentId,
                amount: Number(amount),
                createdAt: serverTimestamp()
            });
            
            // 4. Create Audit Log
            const auditLogRef = doc(collection(firestore, 'audit_logs'));
            batch.set(auditLogRef, {
                action: 'payment.manual_capture',
                actorId: user.uid,
                targetId: paymentId,
                targetType: 'fee_payment',
                meta: { amount: Number(amount), invoiceId: selectedInvoice.id },
                createdAt: serverTimestamp(),
            });

            await batch.commit();
            toast.success("Offline payment recorded successfully.");
            setSelectedInvoiceId('');
            setAmount('');
            setPaymentMethod('');
            setTransactionId('');

        } catch(error) {
            console.error("Error recording offline payment:", error);
            toast.error("Failed to record payment.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
             <Card className="w-full max-w-2xl mx-auto">
                <CardHeader>
                    <CardTitle>Record Offline Payment</CardTitle>
                    <CardDescription>Manually record a payment made via cash, bank transfer, or other offline methods.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="invoice">Select Invoice *</Label>
                        {isLoading ? <Skeleton className="h-10 w-full" /> : (
                            <Select value={selectedInvoiceId} onValueChange={setSelectedInvoiceId} disabled={isSaving}>
                                <SelectTrigger id="invoice"><SelectValue placeholder="Select a pending invoice..." /></SelectTrigger>
                                <SelectContent>
                                    {pendingInvoices?.map(i => <SelectItem key={i.id} value={i.id}>{studentMap.get(i.studentId) || i.studentId.substring(0,6)} - Due: ₹{i.amountDue - i.amountPaid}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        )}
                    </div>
                    {selectedInvoice && (
                         <div className="grid grid-cols-2 gap-4 animate-fadeIn">
                             <div className="space-y-2">
                                <Label htmlFor="amount">Amount Paid *</Label>
                                <Input id="amount" type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} placeholder={`Due: ₹${selectedInvoice.amountDue - selectedInvoice.amountPaid}`} disabled={isSaving} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="method">Payment Method *</Label>
                                <Select value={paymentMethod} onValueChange={setPaymentMethod} disabled={isSaving}>
                                    <SelectTrigger id="method"><SelectValue placeholder="Select method" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">Cash</SelectItem>
                                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                        <SelectItem value="upi">UPI</SelectItem>
                                        <SelectItem value="cheque">Cheque</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                         </div>
                    )}
                    <div className="space-y-2">
                        <Label htmlFor="transactionId">Transaction ID (Optional)</Label>
                        <Input id="transactionId" value={transactionId} onChange={e => setTransactionId(e.target.value)} placeholder="Enter UPI ID, cheque no., etc." disabled={isSaving} />
                    </div>
                    <Button onClick={handleSavePayment} disabled={isSaving || !selectedInvoice || !amount || !paymentMethod} className="w-full">
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2"/> : <Banknote className="h-4 w-4 mr-2"/>}
                        {isSaving ? "Recording..." : "Record Payment"}
                    </Button>
                </CardContent>
            </Card>
        </main>
    )
}
