'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// This is a fallback/redirect component for the generic /admin route.
// The AuthGuard should redirect admins to their specific dashboard
// (e.g., /principal/dashboard) before this page is ever reached.
// If an Accounts Clerk lands here, it could be their main dashboard.
export default function AdminDashboardRedirect() {

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
        <h1 className="text-2xl font-semibold">Fee Management Dashboard</h1>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Receivables</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">₹1.2 Cr</div>
                    <p className="text-xs text-muted-foreground">+5.2% from last month</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Collected Today</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">₹5.6 Lakh</div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Overdue Invoices</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">128</div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Refunds Processed</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">₹25,000</div>
                </CardContent>
            </Card>
        </div>
        
        <div className="text-center mt-8">
            <p className="text-muted-foreground">This dashboard is under construction.</p>
            <p className="text-muted-foreground">Use the navigation to manage Fee Plans and Invoices.</p>
        </div>

      </main>
    </div>
  );
}
