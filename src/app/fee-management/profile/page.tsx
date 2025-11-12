import DashboardLayout from '@/components/DashboardLayout';

export default function FeeManagementProfilePage() {
  return (
    <DashboardLayout allowedRoles={['fee-management']}>
      <h2 className="text-2xl font-semibold">My Profile</h2>
      <p className="text-muted-foreground">View and manage your profile details.</p>
       {/* Placeholder for profile UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Your profile management interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
