
'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

// This page is a redirect to the correct fee plans page.
// It was identified as a duplicate and is now corrected.
export default function FeesRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/fee-plans');
  }, [router]);

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center">
      <LoadingSpinner />
      <p className="text-muted-foreground mt-4">Redirecting to Fee Plans...</p>
    </div>
  );
}
