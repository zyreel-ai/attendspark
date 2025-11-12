import DashboardLayout from '@/components/DashboardLayout';

export default function ViewAttendancePage() {
  return (
    <DashboardLayout allowedRoles={['faculty', 'fee-management']}>
      <h2 className="text-2xl font-semibold">View Attendance Records</h2>
      <p className="text-muted-foreground">Browse attendance records for your courses.</p>
       {/* Placeholder for view attendance UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Attendance records interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
