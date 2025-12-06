'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useCollection, addDocumentNonBlocking, updateDocumentNonBlocking, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, doc, deleteDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PlusCircle, Edit, Trash2, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface FeePlan {
    id: string;
    title: string;
    amount: number;
    currency?: string;
    dueDate: string; // ISO string date "YYYY-MM-DD"
    createdAt?: any;
    createdBy?: string;
}

function FeePlanFormDialog({ isOpen, onOpenChange, plan, onSave, isSaving }: { isOpen: boolean, onOpenChange: (open: boolean) => void, plan: FeePlan | null, onSave: (data: Omit<FeePlan, 'id' | 'createdAt' | 'createdBy'>) => void, isSaving: boolean }) {
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState<number | ''>('');
    const [dueDate, setDueDate] = useState('');
    
    useEffect(() => {
        if (plan && isOpen) {
            setTitle(plan.title);
            setAmount(plan.amount);
            setDueDate(plan.dueDate);
        } else if (isOpen) {
            // Reset for new plan
            setTitle('');
            setAmount('');
            setDueDate(new Date().toISOString().split('T')[0]); // Default to today
        }
    }, [plan, isOpen]);

    const handleSave = () => {
        if (!title || amount === '' || !dueDate) {
            toast.error("All fields are required.");
            return;
        }
        if (Number(amount) <= 0) {
            toast.error("Amount must be a positive number.");
            return;
        }
        onSave({ title, amount: Number(amount), dueDate, currency: 'INR' });
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !isSaving && onOpenChange(open)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{plan ? 'Edit Fee Plan' : 'Add New Fee Plan'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="title">Plan Title *</Label>
                        <Input id="title" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., B.Tech 1st Sem Tuition - 2025" disabled={isSaving} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="amount">Total Amount (INR) *</Label>
                        <Input id="amount" type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} placeholder="e.g., 50000" disabled={isSaving} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="dueDate">Due Date *</Label>
                        <Input id="dueDate" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} disabled={isSaving} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Saving...</> : 'Save Plan'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}


export default function FeePlansPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState<FeePlan | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const plansQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'fees_plans'), orderBy('dueDate', 'desc')) : null, [firestore]);
    const { data: plans, isLoading } = useCollection<FeePlan>(plansQuery);

    const handleAddNew = () => {
        setEditingPlan(null);
        setIsDialogOpen(true);
    };

    const handleEdit = (plan: FeePlan) => {
        setEditingPlan(plan);
        setIsDialogOpen(true);
    };

    const handleDelete = async (plan: FeePlan) => {
        if (!firestore) return;
        if (window.confirm(`Are you sure you want to delete the plan "${plan.title}"? This cannot be undone.`)) {
            try {
                await deleteDoc(doc(firestore, 'fees_plans', plan.id));
                toast.success(`Fee Plan "${plan.title}" has been deleted.`);
            } catch (error) {
                console.error("Error deleting fee plan: ", error);
                toast.error("Failed to delete fee plan.");
            }
        }
    };

    const handleSave = (planData: Omit<FeePlan, 'id' | 'createdAt' | 'createdBy'>) => {
        if (!firestore || !user) return;
        setIsSaving(true);

        const promise = editingPlan
            ? updateDocumentNonBlocking(doc(firestore, 'fees_plans', editingPlan.id), planData)
            : addDocumentNonBlocking(collection(firestore, 'fees_plans'), {
                ...planData,
                createdBy: user.uid,
                createdAt: serverTimestamp(),
            });
        
        promise.then(() => {
            toast.success(`Fee Plan "${planData.title}" has been ${editingPlan ? 'updated' : 'created'}.`);
            setIsDialogOpen(false);
        }).catch((error) => {
            console.error("Error saving fee plan:", error);
            toast.error("Failed to save fee plan.");
        }).finally(() => {
            setIsSaving(false);
        });
    };

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Fee Plan Management</h1>
                    <Button size="sm" onClick={handleAddNew}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New Fee Plan
                    </Button>
                </div>

                <Card className="animate-slideUpAndFade">
                    <CardHeader>
                        <CardTitle>All Fee Plans</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Title</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                                ))}
                                {!isLoading && plans?.map(plan => (
                                    <TableRow key={plan.id}>
                                        <TableCell className="font-medium">{plan.title}</TableCell>
                                        <TableCell>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(plan.amount)}</TableCell>
                                        <TableCell>{new Date(plan.dueDate).toLocaleDateString()}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" onClick={() => handleEdit(plan)}><Edit className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDelete(plan)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {!isLoading && plans?.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                            No fee plans found. Create one to get started.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </main>
             <FeePlanFormDialog
                isOpen={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                plan={editingPlan}
                onSave={handleSave}
                isSaving={isSaving}
            />
        </div>
    );
}
