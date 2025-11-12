import DashboardLayout from '@/components/DashboardLayout';
import { Card } from '@/components/ui/card';

export default function StudentApprovalsPage() {
  return (
    <DashboardLayout title="My Approvals" allowedRoles={['student']} showBackButton>
      <Card className="mt-6 p-6 shadow-md">
        <p>Your approval requests and their statuses will be displayed here.</p>
      </Card>
    </DashboardLayout>
  );
}
