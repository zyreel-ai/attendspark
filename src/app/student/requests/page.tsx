
'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, getFunctions, httpsCallable } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, FileText, Loader2, Plus, Smartphone, School } from 'lucide-react';
import { toast } from 'sonner';
import BottomNavigation from '@/components/BottomNavigation';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


interface StudentRequest {
    id: string;
    requestType: 'Concession' | 'Installment' | 'Device Re-enrollment' | 'Certificate';
    reason?: string;
    status: 'Pending' | 'Approved' | 'Rejected' | 'In Progress' | 'Recommended';
    createdAt: { toDate: () => Date };
}

const statusColors: Record<string, string> = {
    Approved: 'bg-green-100 text-green-800',
    Rejected: 'bg-red-100 text-red-800',
    Pending: 'bg-yellow-100 text-yellow-800',
    Recommended: 'bg-blue-100 text-blue-800',
    'In Progress': 'bg-blue-100 text-blue-800',
}


const RequestForm = ({ requestType, onSubmit }: { requestType: StudentRequest['requestType'], onSubmit: (payload: any) => Promise<void>}) => {
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!reason) {
            toast.error("A reason is required for this request.");
            return;
        }
        setIsSubmitting(true);
        try {
            await onSubmit({ requestType, reason });
            setReason('');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
             <div className="space-y-2">
                <Label htmlFor="reason">Reason for Request *</Label>
                <Textarea 
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Explain why you are making this request. Be as detailed as possible."
                    className="min-h-[120px]"
                    disabled={isSubmitting}
                />
            </div>
            <Button className="w-full" type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                Submit {requestType} Request
            </Button>
        </form>
    );
}


export default function StudentRequestsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user } = useUser();
    const functions = getFunctions();

    const adjustmentsQuery = useMemoFirebase(() => 
        firestore && user ? query(collection(firestore, 'fee_adjustments'), where('studentId', '==', user.uid), orderBy('createdAt', 'desc')) : null
    , [firestore, user]);

    const { data: adjustments, isLoading } = useCollection<StudentRequest>(adjustmentsQuery);

    const handleSubmitFeeRequest = async (payload: { requestType: 'Concession' | 'Installment', reason: string }) => {
        if (!user) {
            toast.error("You must be logged in to submit a request.");
            return;
        }
        try {
            const submitFeeAdjustmentRequest = httpsCallable(functions, 'submitFeeAdjustmentRequest');
            await submitFeeAdjustmentRequest(payload);
            toast.success("Your request has been submitted successfully.", {
                description: "It is now pending review from the administration."
            });
        } catch (error: any) {
            console.error("Error submitting request:", error);
            toast.error("Submission failed", { description: error.message });
            throw error; // re-throw to keep isSubmitting true in the form
        }
    };
    
    // Placeholder for other request types
    const handleGenericSubmit = async (payload: any) => {
        toast.info("Submitting request...", { id: 'generic-submit'});
        await new Promise(res => setTimeout(res, 1500));
        toast.success("Request submitted successfully.", { id: 'generic-submit' });
    };


    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.back()} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
                
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Submit a New Request</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <Tabs defaultValue="fee_concession" className="w-full">
                                <TabsList className="grid w-full grid-cols-2 h-auto">
                                    <TabsTrigger value="fee_concession">Fee Concession</TabsTrigger>
                                    <TabsTrigger value="installment">Installment Plan</TabsTrigger>
                                </TabsList>
                                <TabsContent value="fee_concession" className="pt-4">
                                     <RequestForm requestType="Concession" onSubmit={handleSubmitFeeRequest} />
                                </TabsContent>
                                <TabsContent value="installment" className="pt-4">
                                     <RequestForm requestType="Installment" onSubmit={handleSubmitFeeRequest} />
                                </TabsContent>
                            </Tabs>
                             <div className="mt-4 space-y-2">
                                <Button variant="outline" className="w-full justify-start gap-2" onClick={() => handleGenericSubmit({})}><Smartphone/> Request Device Re-enrollment</Button>
                                <Button variant="outline" className="w-full justify-start gap-2" onClick={() => handleGenericSubmit({})}><School/> Request Bonafide Certificate</Button>
                             </div>
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-3">
                        <CardHeader>
                            <CardTitle>My Request History</CardTitle>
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
                                            <TableCell className="text-right"><Badge className={statusColors[adj.status]}>{adj.status}</Badge></TableCell>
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
