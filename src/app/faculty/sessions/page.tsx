
'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function FacultySessionsRedirect() {
  const router = useRouter();

  useEffect(() => {
    // There isn't a sessions list page, the main flow is to start one from the dashboard
    // So we redirect to the dashboard.
    router.replace('/faculty/dashboard');
  }, [router]);

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center">
      <LoadingSpinner />
      <p className="text-muted-foreground mt-4">Redirecting...</p>
    </div>
  );
}
