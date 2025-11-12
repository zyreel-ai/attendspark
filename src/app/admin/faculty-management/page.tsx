import DashboardLayout from '@/components/DashboardLayout';

export default function FacultyManagementPage() {
  return (
    <DashboardLayout allowedRoles={['admin']}>
      <h2 className="text-2xl font-semibold">Faculty Management</h2>
      <p className="text-muted-foreground">Add, remove, and edit faculty profiles.</p>
       {/* Placeholder for faculty management UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Faculty management interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
