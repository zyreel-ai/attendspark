import DashboardLayout from '@/components/DashboardLayout';
import { Card } from '@/components/ui/card';

export default function ManageCoursesPage() {
  return (
    <DashboardLayout title="Manage Courses" showBackButton>
      <Card className="mt-6 p-6 shadow-md">
        <p>Course management interface will be here.</p>
      </Card>
    </DashboardLayout>
  );
}
