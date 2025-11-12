import DashboardLayout from '@/components/DashboardLayout';

export default function StudentFeeStatusPage() {
  return (
    <DashboardLayout title="My Fee Status" allowedRoles={['student']} showBackButton>
      <p className="text-muted-foreground">Check your current fee payment status and history.</p>
       {/* Placeholder for fee status UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Your fee status and payment history will be displayed here.</p>
      </div>
    </DashboardLayout>
  );
}
