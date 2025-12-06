'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, getFunctions, httpsCallable } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, FileText, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import BottomNavigation from '@/components/BottomNavigation';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

interface FeeAdjustment {
    id: string;
    requestType: 'Concession' | 'Installment';
    reason: string;
    status: 'Pending' | 'Approved' | 'Rejected' | 'In Progress' | 'Recommended';
    createdAt: { toDate: () => Date };
}

export default function FeeAdjustmentsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user } = useUser();
    const functions = getFunctions();

    const [requestType, setRequestType] = useState<'Concession' | 'Installment' | ''>('');
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const adjustmentsQuery = useMemoFirebase(() => 
        firestore && user ? query(collection(firestore, 'fee_adjustments'), where('studentId', '==', user.uid), orderBy('createdAt', 'desc')) : null
    , [firestore, user]);

    const { data: adjustments, isLoading } = useCollection<FeeAdjustment>(adjustmentsQuery);

    const handleSubmit = async () => {
        if (!requestType || !reason) {
            toast.error("Please select a request type and provide a reason.");
            return;
        }
        if (!user) {
            toast.error("You must be logged in to submit a request.");
            return;
        }

        setIsSubmitting(true);
        try {
            const submitFeeAdjustmentRequest = httpsCallable(functions, 'submitFeeAdjustmentRequest');
            await submitFeeAdjustmentRequest({ requestType, reason });
            toast.success("Your request has been submitted successfully.", {
                description: "It is now pending review from the administration."
            });
            setRequestType('');
            setReason('');
        } catch (error: any) {
            console.error("Error submitting request:", error);
            toast.error("Submission failed", { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };


    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.push('/student/fees')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Fees
                </Button>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Card>
                        <CardHeader>
                            <CardTitle>Request Fee Adjustment</CardTitle>
                            <CardDescription>Submit a request for a fee concession or an installment plan. Please provide a clear reason.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div className="space-y-2">
                                <Label htmlFor="request-type">Request Type *</Label>
                                <Select value={requestType} onValueChange={(v) => setRequestType(v as any)} disabled={isSubmitting}>
                                    <SelectTrigger id="request-type"><SelectValue placeholder="Select request type" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Concession">Fee Concession</SelectItem>
                                        <SelectItem value="Installment">Installment Plan</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="reason">Reason *</Label>
                                <Textarea 
                                    id="reason"
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    placeholder="Explain why you are requesting this adjustment. Be as detailed as possible."
                                    className="min-h-[120px]"
                                    disabled={isSubmitting}
                                />
                            </div>
                            {/* File upload can be added here in the future */}
                            <Button className="w-full" onClick={handleSubmit} disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                                Submit Request
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Request History</CardTitle>
                        </CardHeader>
                         <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Submitted</TableHead>
                                        <TableHead className="text-right">Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {isLoading && Array.from({ length: 3 }).map((_, i) => (
                                        <TableRow key={i}><TableCell colSpan={3}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                                    ))}
                                    {!isLoading && adjustments?.map(adj => (
                                        <TableRow key={adj.id}>
                                            <TableCell>{adj.requestType}</TableCell>
                                            <TableCell>{adj.createdAt.toDate().toLocaleDateString()}</TableCell>
                                            <TableCell className="text-right"><Badge>{adj.status}</Badge></TableCell>
                                        </TableRow>
                                    ))}
                                     {!isLoading && adjustments?.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={3} className="text-center h-24 text-muted-foreground">
                                                You have not submitted any requests.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                         </CardContent>
                    </Card>
                </div>

            </main>
            <BottomNavigation />
        </div>
    );
}
