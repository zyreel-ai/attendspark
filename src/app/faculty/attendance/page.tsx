
'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function FacultyAttendanceRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirect immediately to the main analytics page for faculty
    router.replace('/faculty/analytics');
  }, [router]);

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center">
      <LoadingSpinner />
      <p className="text-muted-foreground mt-4">Redirecting to Analytics...</p>
    </div>
  );
}
