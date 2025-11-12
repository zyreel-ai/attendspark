import DashboardLayout from '@/components/DashboardLayout';

export default function ViewStudentAttendancePage() {
  return (
    <DashboardLayout allowedRoles={['student']}>
      <h2 className="text-2xl font-semibold">My Attendance Record</h2>
      <p className="text-muted-foreground">Review your attendance status for all courses.</p>
       {/* Placeholder for student attendance UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>Your attendance records will be displayed here.</p>
      </div>
    </DashboardLayout>
  );
}
