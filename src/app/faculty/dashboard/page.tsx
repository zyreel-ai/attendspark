import DashboardLayout from '@/components/DashboardLayout';

export default function FacultyDashboard() {
  return (
    <DashboardLayout allowedRoles={['faculty', 'fee-management']}>
      <h2 className="text-2xl font-semibold">Faculty Features</h2>
       <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Mark Attendance</h3>
            <p className="text-sm text-muted-foreground">Generate QR code for attendance.</p>
        </div>
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">View Attendance</h3>
             <p className="text-sm text-muted-foreground">Check attendance records for your courses.</p>
        </div>
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Manage Courses</h3>
             <p className="text-sm text-muted-foreground">View and update your assigned courses.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
