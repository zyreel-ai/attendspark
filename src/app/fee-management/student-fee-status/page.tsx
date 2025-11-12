import DashboardLayout from '@/components/DashboardLayout';

export default function StudentFeeStatusPage() {
  return (
    <DashboardLayout title="Student Fee Status" showBackButton>
      <p className="text-muted-foreground">Search and manage fee payments for individual students.</p>
      {/* Placeholder for student fee status UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Student fee management interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
