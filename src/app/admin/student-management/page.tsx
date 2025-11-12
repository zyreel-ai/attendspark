import DashboardLayout from '@/components/DashboardLayout';

export default function StudentManagementPage() {
  return (
    <DashboardLayout allowedRoles={['admin']}>
      <h2 className="text-2xl font-semibold">Student Management</h2>
      <p className="text-muted-foreground">Manage student records, enrollment, and details.</p>
       {/* Placeholder for student management UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Student management interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
