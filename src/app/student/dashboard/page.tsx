'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function StudentDashboard() {
  const features = [
    {
      title: 'Scan QR for Attendance',
      description: 'Mark your attendance by scanning the code.',
      href: '/student/scan-qr',
    },
    {
      title: 'View My Attendance',
      description: 'Check your attendance record.',
      href: '/student/view-attendance',
    },
    {
      title: 'Fee Status',
      description: 'Check your fee payment status.',
      href: '/student/fee-status',
    },
  ];

  return (
    <DashboardLayout allowedRoles={['student']}>
      <h2 className="text-2xl font-semibold">Student Features</h2>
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