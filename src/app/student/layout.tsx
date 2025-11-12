'use client';

import { DashboardBottomNav } from '@/components/DashboardBottomNav';
import { studentNavItems } from '@/config/nav';
import { useIsMobile } from '@/hooks/use-mobile';
import React from 'react';

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile();

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1 pb-16 md:pb-0">{children}</main>
      {isMobile && <DashboardBottomNav items={studentNavItems} />}
    </div>
  );
}
