'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection, addDocumentNonBlocking, updateDocumentNonBlocking, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, doc, writeBatch, serverTimestamp, orderBy } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PlusCircle, Edit, Trash2, Loader2, Send } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

interface FeeInvoice {
    id: string;
    studentId: string;
    planId: string;
    amountDue: number;
    amountPaid: number;
    status: 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled';
    dueDate: string;
    issuedAt: { toDate: () => Date };
}

interface FeePlan {
    id: string;
    title: string;
    amount: number;
    dueDate: string;
}

interface Student {
    id: string;
    name: string;
    department?: string;
    year?: string;
    section?: string;
}

const statusColors: Record<FeeInvoice['status'], 'default' | 'secondary' | 'destructive' | 'outline'> = {
    paid: 'default',
    pending: 'secondary',
    partial: 'outline',
    overdue: 'destructive',
    cancelled: 'destructive'
};


function InvoiceFormDialog({ isOpen, onOpenChange, onSave, isSaving, plans, students }: { isOpen: boolean, onOpenChange: (open: boolean) => void, onSave: (planId: string, studentIds: string[]) => void, isSaving: boolean, plans: FeePlan[], students: Student[] }) {
    const [selectedPlanId, setSelectedPlanId] = useState('');
    const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

    const handleSave = () => {
        if (!selectedPlanId || selectedStudentIds.length === 0) {
            toast.error("Please select a fee plan and at least one student.");
            return;
        }
        onSave(selectedPlanId, selectedStudentIds);
    };
    
    // This is a simplified student selector. A real app would have search/filter.
    const handleStudentSelection = (studentId: string) => {
        setSelectedStudentIds(prev => 
            prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
        );
    }

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !isSaving && onOpenChange(open)}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Generate New Invoices</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="plan">Fee Plan *</Label>
                         <Select value={selectedPlanId} onValueChange={setSelectedPlanId} disabled={isSaving}>
                            <SelectTrigger id="plan"><SelectValue placeholder="Select a fee plan..." /></SelectTrigger>
                            <SelectContent>
                                {plans.map(p => <SelectItem key={p.id} value={p.id}>{p.title} (₹{p.amount})</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                         <Label>Students *</Label>
                         <div className="h-64 overflow-y-auto border rounded-md p-2 space-y-1">
                            {students.map(s => (
                                <div key={s.id} className="flex items-center justify-between p-1 rounded hover:bg-muted">
                                    <Label htmlFor={`student-${s.id}`} className="text-sm font-normal">{s.name} ({s.department})</Label>
                                    <input type="checkbox" id={`student-${s.id}`} checked={selectedStudentIds.includes(s.id)} onChange={() => handleStudentSelection(s.id)} />
                                </div>
                            ))}
                         </div>
                         <p className="text-xs text-muted-foreground">{selectedStudentIds.length} student(s) selected.</p>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving || !selectedPlanId || selectedStudentIds.length === 0}>
                        {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Generating...</> : `Generate ${selectedStudentIds.length} Invoice(s)`}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}


export default function FeeInvoicesPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const invoicesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'fee_invoices'), orderBy('issuedAt', 'desc')) : null, [firestore]);
    const { data: invoices, isLoading: invoicesLoading } = useCollection<FeeInvoice>(invoicesQuery);

    const plansQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'fees_plans')) : null, [firestore]);
    const { data: plans, isLoading: plansLoading } = useCollection<FeePlan>(plansQuery);
    
    const studentsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'student')) : null, [firestore]);
    const { data: students, isLoading: studentsLoading } = useCollection<Student>(studentsQuery);
    
    const planMap = useMemo(() => new Map(plans?.map(p => [p.id, p.title])), [plans]);
    const studentMap = useMemo(() => new Map(students?.map(s => [s.id, s.name])), [students]);

    const handleGenerate = async (planId: string, studentIds: string[]) => {
        if (!firestore || !user) return;
        const selectedPlan = plans?.find(p => p.id === planId);
        if (!selectedPlan) {
            toast.error("Selected fee plan not found.");
            return;
        }

        setIsSaving(true);
        try {
            const batch = writeBatch(firestore);
            
            studentIds.forEach(studentId => {
                const invoiceRef = doc(collection(firestore, 'fee_invoices'));
                batch.set(invoiceRef, {
                    studentId,
                    planId,
                    amountDue: selectedPlan.amount,
                    amountPaid: 0,
                    status: 'pending',
                    dueDate: selectedPlan.dueDate,
                    issuedAt: serverTimestamp(),
                    issuedBy: user.uid,
                });
            });

            await batch.commit();
            toast.success(`${studentIds.length} invoice(s) generated successfully.`);
            setIsDialogOpen(false);
        } catch (error) {
            console.error("Error generating invoices:", error);
            toast.error("Failed to generate invoices.");
        } finally {
            setIsSaving(false);
        }
    };
    
    const isLoading = invoicesLoading || plansLoading || studentsLoading;

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Fee Invoice Management</h1>
                    <Button size="sm" onClick={() => setIsDialogOpen(true)} disabled={isLoading}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Generate Invoices
                    </Button>
                </div>

                <Card className="animate-slideUpAndFade">
                    <CardHeader>
                        <CardTitle>All Generated Invoices</CardTitle>
                        <CardDescription>View, manage, and track all student fee invoices.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Invoice For</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Issued On</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                                ))}
                                {!isLoading && invoices?.map(inv => (
                                    <TableRow key={inv.id}>
                                        <TableCell>{studentMap.get(inv.studentId) || inv.studentId.substring(0,8)}</TableCell>
                                        <TableCell>{planMap.get(inv.planId) || inv.planId.substring(0,8)}</TableCell>
                                        <TableCell>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(inv.amountDue)}</TableCell>
                                        <TableCell><Badge variant={statusColors[inv.status]} className="capitalize">{inv.status}</Badge></TableCell>
                                        <TableCell>{inv.issuedAt.toDate().toLocaleDateString()}</TableCell>
                                    </TableRow>
                                ))}
                                {!isLoading && invoices?.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                            No invoices generated yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </main>
             <InvoiceFormDialog
                isOpen={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                onSave={handleGenerate}
                isSaving={isSaving}
                plans={plans || []}
                students={students || []}
            />
        </div>
    );
}
