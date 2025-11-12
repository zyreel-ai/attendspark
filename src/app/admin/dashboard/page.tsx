'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboard() {
  const features = [
    {
      title: 'User Management',
      description: 'Assign roles, reset passwords.',
      href: '/admin/user-management',
    },
    {
      title: 'Faculty Management',
      description: 'Add, remove, or edit faculty details.',
      href: '/admin/faculty-management',
    },
    {
      title: 'Student Management',
      description: 'Manage student records and enrollments.',
      href: '/admin/student-management',
    },
    {
        title: 'Fee Management Oversight',
        description: 'Oversee fee structures and payments.',
        href: '/admin/fee-management-oversight',
    },
  ];

  return (
    <DashboardLayout allowedRoles={['admin']}>
      <h2 className="text-2xl font-semibold">Admin Features</h2>
      <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Link href={feature.href} key={feature.title} className="hover:no-underline">
            <Card className="flex h-full flex-col justify-between transition-all hover:shadow-lg hover:border-primary">
              <CardHeader>
                <CardTitle className="text-xl">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm">
                  <p className="text-muted-foreground">{feature.description}</p>
                  <ArrowRight className="h-4 w-4 text-primary" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </DashboardLayout>
  );
}
