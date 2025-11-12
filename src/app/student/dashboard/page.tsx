import DashboardLayout from '@/components/DashboardLayout';

export default function StudentDashboard() {
  return (
    <DashboardLayout allowedRoles={['student']}>
      <h2 className="text-2xl font-semibold">Student Features</h2>
      <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Scan QR for Attendance</h3>
            <p className="text-sm text-muted-foreground">Mark your attendance by scanning the code.</p>
        </div>
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">View My Attendance</h3>
             <p className="text-sm text-muted-foreground">Check your attendance record.</p>
        </div>
        <div className="rounded-lg bg-card p-6 shadow">
            <h3 className="font-bold">Fee Status</h3>
             <p className="text-sm text-muted-foreground">Check your fee payment status.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
