import DashboardLayout from '@/components/DashboardLayout';

export default function ManageCoursesPage() {
  return (
    <DashboardLayout allowedRoles={['faculty', 'fee-management']}>
      <h2 className="text-2xl font-semibold">Manage Courses</h2>
      <p className="text-muted-foreground">View and manage details of your assigned courses.</p>
       {/* Placeholder for manage courses UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Course management interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
