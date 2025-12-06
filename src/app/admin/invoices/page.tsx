'use client';

import { useState, useMemo, useEffect } from 'react';
import { useFirestore, useCollection, addDocumentNonBlocking, updateDocumentNonBlocking, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, doc, deleteDoc, serverTimestamp, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PlusCircle, Edit, Trash2, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';


export interface FeeInvoice {
    id: string;
    studentId: string;
    planId: string;
    amountDue: number;
    amountPaid: number;
    status: "pending" | "partial" | "paid" | "overdue" | "cancelled";
    dueDate: string;
    issuedAt?: any;
    issuedBy?: string;
}

export interface User {
  id: string;
  name: string;
}

export interface FeePlan {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
}

const statusVariant: Record<FeeInvoice['status'], 'default' | 'destructive' | 'secondary' | 'outline'> = {
    paid: 'default',
    pending: 'secondary',
    partial: 'outline',
    overdue: 'destructive',
    cancelled: 'destructive'
};


function InvoiceFormDialog({ isOpen, onOpenChange, invoice, onSave, isSaving, students, feePlans }: { isOpen: boolean, onOpenChange: (open: boolean) => void, invoice: FeeInvoice | null, onSave: (data: Omit<FeeInvoice, 'id' | 'issuedAt' | 'issuedBy' | 'amountPaid'>) => void, isSaving: boolean, students: User[], feePlans: FeePlan[] }) {
    const [studentId, setStudentId] = useState('');
    const [planId, setPlanId] = useState('');
    const [amountDue, setAmountDue] = useState<number | ''>('');
    const [status, setStatus] = useState<FeeInvoice['status']>('pending');
    const [dueDate, setDueDate] = useState('');

    useEffect(() => {
        if (isOpen) {
            if (invoice) {
                setStudentId(invoice.studentId);
                setPlanId(invoice.planId);
                setAmountDue(invoice.amountDue);
                setStatus(invoice.status);
                setDueDate(invoice.dueDate);
            } else {
                setStudentId('');
                setPlanId('');
                setAmountDue('');
                setStatus('pending');
                setDueDate('');
            }
        }
    }, [invoice, isOpen]);
    
    useEffect(() => {
        if (planId && !invoice) { // Only auto-fill for new invoices
            const selectedPlan = feePlans.find(p => p.id === planId);
            if (selectedPlan) {
                setAmountDue(selectedPlan.amount);
                setDueDate(selectedPlan.dueDate);
            }
        }
    }, [planId, feePlans, invoice]);

    const handleSave = () => {
        if (!studentId || !planId || amountDue === '' || !status || !dueDate) {
            toast.error("All fields are required.");
            return;
        }
        if (Number(amountDue) <= 0) {
            toast.error("Amount must be a positive number.");
            return;
        }
        onSave({ studentId, planId, amountDue: Number(amountDue), status, dueDate });
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !isSaving && onOpenChange(open)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{invoice ? 'Edit Fee Invoice' : 'Create New Fee Invoice'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-4">
                    <div className="space-y-2">
                        <Label htmlFor="planId">Fee Plan *</Label>
                        <Select value={planId} onValueChange={setPlanId} disabled={isSaving}>
                            <SelectTrigger id="planId"><SelectValue placeholder="Select a fee plan" /></SelectTrigger>
                            <SelectContent>
                                {feePlans.map(plan => <SelectItem key={plan.id} value={plan.id}>{plan.title}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="studentId">Student *</Label>
                        <Select value={studentId} onValueChange={setStudentId} disabled={isSaving}>
                            <SelectTrigger id="studentId"><SelectValue placeholder="Select a student" /></SelectTrigger>
                            <SelectContent>
                                {students.map(student => <SelectItem key={student.id} value={student.id}>{student.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="amountDue">Amount Due (INR) *</Label>
                            <Input id="amountDue" type="number" value={amountDue} onChange={e => setAmountDue(Number(e.target.value))} placeholder="Amount" disabled={isSaving || (!!planId && !invoice)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="dueDate">Due Date *</Label>
                            <Input id="dueDate" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} disabled={isSaving || (!!planId && !invoice)} />
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="status">Status *</Label>
                        <Select value={status} onValueChange={(v) => setStatus(v as FeeInvoice['status'])} disabled={isSaving || invoice?.status === 'paid' || invoice?.status === 'partial'}>
                            <SelectTrigger id="status"><SelectValue placeholder="Select status" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="overdue">Overdue</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                                {invoice && (invoice.status === 'paid' || invoice.status === 'partial') && <SelectItem value={invoice.status} disabled>{invoice.status}</SelectItem>}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Saving...</> : 'Save Invoice'}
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
    const [editingInvoice, setEditingInvoice] = useState<FeeInvoice | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const invoicesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'fee_invoices')) : null, [firestore]);
    const { data: invoices, isLoading: isLoadingInvoices } = useCollection<FeeInvoice>(invoicesQuery);
    
    const studentsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'student')) : null, [firestore]);
    const { data: students, isLoading: isLoadingStudents } = useCollection<User>(studentsQuery);
    
    const feePlansQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'fees_plans')) : null, [firestore]);
    const { data: feePlans, isLoading: isLoadingPlans } = useCollection<FeePlan>(feePlansQuery);
    
    const studentMap = useMemo(() => new Map(students?.map(s => [s.id, s.name])), [students]);
    
    const isLoading = isLoadingInvoices || isLoadingStudents || isLoadingPlans;

    const handleAddNew = () => {
        setEditingInvoice(null);
        setIsDialogOpen(true);
    };

    const handleEdit = (invoice: FeeInvoice) => {
        setEditingInvoice(invoice);
        setIsDialogOpen(true);
    };

    const handleDelete = async (invoice: FeeInvoice) => {
        if (!firestore) return;
        if (window.confirm(`Are you sure you want to delete this invoice? This cannot be undone.`)) {
            try {
                await deleteDoc(doc(firestore, 'fee_invoices', invoice.id));
                toast.success(`Invoice has been deleted.`);
            } catch (error) {
                console.error("Error deleting invoice: ", error);
                toast.error("Failed to delete invoice.");
            }
        }
    };

    const handleSave = (invoiceData: Omit<FeeInvoice, 'id' | 'issuedAt' | 'issuedBy' | 'amountPaid'>) => {
        if (!firestore || !user) return;
        setIsSaving(true);
        const promise = editingInvoice
            ? updateDocumentNonBlocking(doc(firestore, 'fee_invoices', editingInvoice.id), invoiceData)
            : addDocumentNonBlocking(collection(firestore, 'fee_invoices'), {
                ...invoiceData,
                amountPaid: 0,
                issuedAt: serverTimestamp(),
                issuedBy: user.uid,
            });
        
        promise.then(() => {
            toast.success(`Invoice has been ${editingInvoice ? 'updated' : 'created'}.`);
            setIsDialogOpen(false);
        }).catch((error) => {
            console.error("Error saving invoice:", error);
            toast.error("Failed to save invoice.");
        }).finally(() => {
            setIsSaving(false);
        });
    };

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Fee Invoice Management</h1>
                    <Button size="sm" onClick={handleAddNew}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Create New Invoice
                    </Button>
                </div>

                <Card className="animate-slideUpAndFade">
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
                                    <TableHead>Status</TableHead>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}><TableCell colSpan={6}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                                ))}
                                {!isLoading && invoices?.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                            No invoices found.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {!isLoading && invoices?.map(invoice => (
                                    <TableRow key={invoice.id}>
                                        <TableCell>{studentMap.get(invoice.studentId) || invoice.studentId}</TableCell>
                                        <TableCell>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(invoice.amountDue)}</TableCell>
                                        <TableCell>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(invoice.amountPaid)}</TableCell>
                                        <TableCell><Badge variant={statusVariant[invoice.status]} className="capitalize">{invoice.status}</Badge></TableCell>
                                        <TableCell>{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" onClick={() => handleEdit(invoice)}><Edit className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDelete(invoice)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </main>
             <InvoiceFormDialog
                isOpen={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                invoice={editingInvoice}
                onSave={handleSave}
                isSaving={isSaving}
                students={students || []}
                feePlans={feePlans || []}
            />
        </div>
    );
}
