'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useCollection, addDocumentNonBlocking, updateDocumentNonBlocking, useMemoFirebase } from '@/firebase';
import { collection, query, doc, deleteDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PlusCircle, Edit, Trash2, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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

function InvoiceFormDialog({ isOpen, onOpenChange, invoice, onSave, isSaving }: { isOpen: boolean, onOpenChange: (open: boolean) => void, invoice: FeeInvoice | null, onSave: (data: Omit<FeeInvoice, 'id' | 'issuedAt' | 'issuedBy' | 'amountPaid'>) => void, isSaving: boolean }) {
    const [studentId, setStudentId] = useState('');
    const [planId, setPlanId] = useState('');
    const [amountDue, setAmountDue] = useState<number | ''>('');
    const [status, setStatus] = useState<FeeInvoice['status']>('pending');
    const [dueDate, setDueDate] = useState('');

    useEffect(() => {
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
    }, [invoice, isOpen]);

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
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{invoice ? 'Edit Fee Invoice' : 'Create New Fee Invoice'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    {/* Add form fields for studentId, planId, amountDue, status, dueDate */}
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
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState<FeeInvoice | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const invoicesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'fee_invoices')) : null, [firestore]);
    const { data: invoices, isLoading } = useCollection<FeeInvoice>(invoicesQuery);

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
        if (!firestore) return;
        setIsSaving(true);
        const promise = editingInvoice
            ? updateDocumentNonBlocking(doc(firestore, 'fee_invoices', editingInvoice.id), invoiceData)
            : addDocumentNonBlocking(collection(firestore, 'fee_invoices'), {
                ...invoiceData,
                amountPaid: 0,
                issuedAt: serverTimestamp(),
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

                <Card>
                    <CardHeader>
                        <CardTitle>All Invoices</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student ID</TableHead>
                                    <TableHead>Amount Due</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                                ))}
                                {!isLoading && invoices?.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                            No invoices found.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {!isLoading && invoices?.map(invoice => (
                                    <TableRow key={invoice.id}>
                                        <TableCell>{invoice.studentId}</TableCell>
                                        <TableCell>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(invoice.amountDue)}</TableCell>
                                        <TableCell>{invoice.status}</TableCell>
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
            />
        </div>
    );
}
