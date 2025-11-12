import DashboardLayout from '@/components/DashboardLayout';

export default function AdminDashboard() {
  return (
    <DashboardLayout allowedRoles={['admin']}>
      <h2 className="text-2xl font-semibold">Admin Features</h2>
      <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">User Management</h3>
            <p className="text-sm text-muted-foreground">Assign roles, reset passwords.</p>
        </div>
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Faculty Management</h3>
             <p className="text-sm text-muted-foreground">Add, remove, or edit faculty details.</p>
        </div>
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Student Management</h3>
             <p className="text-sm text-muted-foreground">Manage student records and enrollments.</p>
        </div>
         <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Fee Management</h3>
             <p className="text-sm text-muted-foreground">Oversee fee structures and payments.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
