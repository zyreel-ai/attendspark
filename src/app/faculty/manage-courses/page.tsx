import DashboardLayout from '@/components/DashboardLayout';

export default function ManageCoursesPage() {
  return (
    <DashboardLayout title="Manage Courses" showBackButton>
      <p className="text-muted-foreground">View and manage details of your assigned courses.</p>
       {/* Placeholder for manage courses UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Course management interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
