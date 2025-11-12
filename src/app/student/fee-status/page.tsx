import DashboardLayout from '@/components/DashboardLayout';

export default function StudentFeeStatusPage() {
  return (
    <DashboardLayout title="My Fee Status" allowedRoles={['student']} showBackButton>
       {/* Placeholder for fee status UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Your fee status and payment history will be displayed here.</p>
      </div>
    </DashboardLayout>
  );
}
