'use client';

import { DashboardBottomNav } from '@/components/DashboardBottomNav';
import { facultyNavItems } from '@/config/nav';
import { useIsMobile } from '@/hooks/use-mobile';
import React from 'react';

export default function FacultyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile();

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1 pb-16 md:pb-0">{children}</main>
      {isMobile && <DashboardBottomNav items={facultyNavItems} />}
    </div>
  );
}
