import DashboardLayout from '@/components/DashboardLayout';
import { Card } from '@/components/ui/card';

export default function ViewAttendancePage() {
  return (
    <DashboardLayout title="My Attendance" allowedRoles={['student']} showBackButton>
      <Card className="mt-6 p-6 shadow-md">
        <p>Your attendance records will be displayed here.</p>
      </Card>
    </DashboardLayout>
  );
}
