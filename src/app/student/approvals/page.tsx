import DashboardLayout from '@/components/DashboardLayout';

export default function StudentApprovalsPage() {
  return (
    <DashboardLayout allowedRoles={['student']}>
      <h2 className="text-2xl font-semibold">My Approvals</h2>
      <p className="text-muted-foreground">
        Track the status of your requests and approvals.
      </p>
      {/* Placeholder for approvals UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Your approval requests and their statuses will be displayed here.</p>
      </div>
    </DashboardLayout>
  );
}
