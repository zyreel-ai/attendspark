import DashboardLayout from '@/components/DashboardLayout';
import { Card } from '@/components/ui/card';

export default function FacultyProfilePage() {
  return (
    <DashboardLayout title="My Profile" showBackButton>
      <Card className="mt-6 p-6 shadow-md">
        <p>Your profile management interface will be here.</p>
      </Card>
    </DashboardLayout>
  );
}
