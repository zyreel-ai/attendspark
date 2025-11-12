import DashboardLayout from '@/components/DashboardLayout';

export default function StudentManagementPage() {
  return (
    <DashboardLayout title="Student Management" showBackButton>
      <p className="text-muted-foreground">Manage student records, enrollment, and details.</p>
       {/* Placeholder for student management UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Student management interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
