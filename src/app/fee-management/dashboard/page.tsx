'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function FeeManagementDashboard() {
  const features = [
    {
      title: 'Student Fee Status',
      description: 'View and update student fee payments.',
      href: '/fee-management/student-fee-status',
    },
    {
      title: 'Generate Reports',
      description: 'Create reports for pending fees and collections.',
      href: '/fee-management/generate-reports',
    },
    {
      title: 'Fee Structure',
      description: 'Define and manage fee structures for courses.',
      href: '/fee-management/fee-structure',
    },
  ];

  return (
    <DashboardLayout allowedRoles={['fee-management']}>
      <h2 className="text-2xl font-semibold">Fee Management Features</h2>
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
