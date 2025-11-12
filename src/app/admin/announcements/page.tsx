'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Construction } from 'lucide-react';

export default function AnnouncementsPage() {
  return (
    <DashboardLayout title="Announcements" showBackButton allowedRoles={['admin']}>
      <Card>
        <CardHeader>
          <CardTitle>Coming Soon</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center space-y-4 p-8 text-center">
          <Construction className="h-16 w-16 text-muted-foreground" />
          <p className="text-muted-foreground">
            The campus-wide announcements module is currently under construction.
          </p>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
