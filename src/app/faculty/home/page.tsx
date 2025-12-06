
'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function FacultyHomePage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect immediately to the main dashboard for faculty
    router.replace('/faculty/dashboard');
  }, [router]);

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}
