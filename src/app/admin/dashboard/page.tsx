'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboard() {
  const features = [
    {
      title: 'User Management',
      href: '/admin/user-management',
      description: 'Create, edit, and manage all user accounts.'
    },
    {
      title: 'Department Management',
      href: '/admin/faculty-management',
      description: 'Manage academic departments and HODs.'
    },
    {
      title: 'Geofencing Setup',
      href: '/admin/fee-management-oversight',
      description: 'Define and manage campus location data.'
    },
    {
      title: 'Campus-Wide Analytics',
      href: '/admin/student-management',
      description: 'View attendance and user statistics.'
    },
    {
      title: 'Announcements',
      href: '/admin/announcements',
      description: 'Broadcast announcements to users.'
    },
  ];

  return (
    <DashboardLayout title="Admin Dashboard" allowedRoles={['admin']}>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Link href={feature.href} key={feature.title} className="hover:no-underline">
            <Card className="flex h-full transform-gpu flex-col justify-between shadow-md transition-all hover:-translate-y-1 hover:shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-end text-sm text-primary">
                  <ArrowRight className="h-4 w-4" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </DashboardLayout>
  );
}
