import DashboardLayout from '@/components/DashboardLayout';
import { Card } from '@/components/ui/card';

export default function ViewAttendancePage() {
  return (
    <DashboardLayout title="View Attendance" showBackButton>
      <Card className="mt-6 p-6 shadow-md">
        <p>Attendance records interface will be here.</p>
      </Card>
    </DashboardLayout>
  );
}
