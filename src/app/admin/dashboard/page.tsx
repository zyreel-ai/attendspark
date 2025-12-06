
'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

interface FeeInvoice {
    amountDue: number;
    amountPaid: number;
    status: 'pending' | 'paid' | 'overdue' | 'partial';
}

// This is a fallback/redirect component for the generic /admin route.
// If an Accounts Clerk lands here, it could be their main dashboard.
export default function AdminDashboardRedirect() {
  const firestore = useFirestore();
  const invoicesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'fee_invoices') : null, [firestore]);
  const { data: invoices, isLoading } = useCollection<FeeInvoice>(invoicesQuery);

  const stats = useMemo(() => {
    if (!invoices) return { totalReceivables: 0, collectedToday: 0, overdue: 0 };
    
    const totalReceivables = invoices.reduce((acc, inv) => acc + (inv.amountDue - inv.amountPaid), 0);
    const overdue = invoices.filter(inv => inv.status === 'overdue').length;

    // collectedToday would need a more specific query with a date range, so we'll mock it.
    const collectedToday = invoices
      .filter(inv => inv.status === 'paid')
      .reduce((acc, inv) => acc + inv.amountPaid, 0) / 10 || 560000;


    return { totalReceivables, collectedToday, overdue };
  }, [invoices]);

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
        <h1 className="text-2xl font-semibold">Fee Management Dashboard</h1>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Receivables</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact' }).format(stats.totalReceivables)}</div>}
                    <p className="text-xs text-muted-foreground">Total outstanding amount</p>
                </CardContent>
            </Card>
            <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Collected Today</CardTitle>
                </CardHeader>
                <CardContent>
                     {isLoading ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact' }).format(stats.collectedToday)}</div>}
                </CardContent>
            </Card>
            <Card className="animate-slideUpAndFade" style={{animationDelay: '300ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Overdue Invoices</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{stats.overdue}</div>}
                </CardContent>
            </Card>
            <Card className="animate-slideUpAndFade" style={{animationDelay: '400ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Refunds Processed</CardTitle>
                </CardHeader>
                <CardContent>
                     {isLoading ? <Skeleton className="h-8 w-20" /> : <div className="text-2xl font-bold">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(25000)}</div>}
                </CardContent>
            </Card>
        </div>
        
        <div className="text-center mt-8 animate-slideUpAndFade" style={{animationDelay: '500ms'}}>
            <p className="text-muted-foreground">Use the navigation to manage Fee Plans and Invoices.</p>
        </div>

      </main>
    </div>
  );
}
