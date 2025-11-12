import DashboardLayout from '@/components/DashboardLayout';

export default function HodDashboard() {
  return (
    <DashboardLayout allowedRoles={['hod']}>
      <h2 className="text-2xl font-semibold">HOD Features</h2>
       <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Department Overview</h3>
            <p className="text-sm text-muted-foreground">View department analytics.</p>
        </div>
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Approve Requests</h3>
             <p className="text-sm text-muted-foreground">Review and approve faculty requests.</p>
        </div>
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Assign Courses</h3>
             <p className="text-sm text-muted-foreground">Assign courses to faculty members.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
