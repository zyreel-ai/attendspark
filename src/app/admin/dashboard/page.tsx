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
    },
    {
      title: 'Faculty Management',
      href: '/admin/faculty-management',
    },
    {
      title: 'Student Management',
      href: '/admin/student-management',
    },
    {
      title: 'Fee Management Oversight',
      href: '/admin/fee-management-oversight',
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
