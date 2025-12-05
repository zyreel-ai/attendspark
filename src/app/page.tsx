
'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

/**
 * This is the root page of the application.
 * It now simply redirects to the main landing page. The AuthGuard will handle
 * redirecting authenticated users to their respective dashboards.
 */
export default function RootRouterPage() {
  const router = useRouter();
  
  useEffect(() => {
    router.replace('/landing');
  }, [router]);

  // Display a loading spinner while redirecting.
  return (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}
