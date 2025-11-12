import DashboardLayout from '@/components/DashboardLayout';

export default function StudentFeeStatusPage() {
  return (
    <DashboardLayout allowedRoles={['fee-management']}>
      <h2 className="text-2xl font-semibold">Student Fee Status</h2>
      <p className="text-muted-foreground">Search and manage fee payments for individual students.</p>
      {/* Placeholder for student fee status UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Student fee management interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
