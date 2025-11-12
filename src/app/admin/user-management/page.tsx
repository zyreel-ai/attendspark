import DashboardLayout from '@/components/DashboardLayout';

export default function UserManagementPage() {
  return (
    <DashboardLayout allowedRoles={['admin']}>
      <h2 className="text-2xl font-semibold">User Management</h2>
      <p className="text-muted-foreground">Here you can manage user roles and permissions.</p>
      {/* Placeholder for user management UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>User management interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
