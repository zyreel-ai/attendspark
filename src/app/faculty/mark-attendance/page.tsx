import DashboardLayout from '@/components/DashboardLayout';

export default function MarkAttendancePage() {
  return (
    <DashboardLayout allowedRoles={['faculty', 'fee-management']}>
      <h2 className="text-2xl font-semibold">Mark Attendance</h2>
      <p className="text-muted-foreground">Select a course to generate a QR code for attendance.</p>
      {/* Placeholder for mark attendance UI */}
      <div className="mt-6 rounded-lg border bg-card p-6 shadow-sm">
        <p>QR Code generation interface will be here.</p>
      </div>
    </DashboardLayout>
  );
}
