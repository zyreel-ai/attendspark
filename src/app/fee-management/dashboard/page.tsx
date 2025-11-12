import DashboardLayout from '@/components/DashboardLayout';

export default function FeeManagementDashboard() {
  return (
    <DashboardLayout allowedRoles={['fee-management']}>
      <h2 className="text-2xl font-semibold">Fee Management Features</h2>
       <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Student Fee Status</h3>
            <p className="text-sm text-muted-foreground">View and update student fee payments.</p>
        </div>
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Generate Reports</h3>
             <p className="text-sm text-muted-foreground">Create reports for pending fees and collections.</p>
        </div>
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Fee Structure</h3>
             <p className="text-sm text-muted-foreground">Define and manage fee structures for courses.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
