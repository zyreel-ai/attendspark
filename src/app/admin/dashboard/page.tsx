'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

// This is a fallback/redirect component for the generic /admin route.
// The AuthGuard should redirect admins to their specific dashboard
// (e.g., /principal/dashboard) before this page is ever reached.
export default function AdminDashboardRedirect() {
  const router = useRouter();
  
  useEffect(() => {
    // If an admin user lands here, push them to the login page,
    // which will trigger the AuthGuard's logic to find their correct dashboard.
    router.replace('/login');
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingSpinner />
      <p className="ml-4">Redirecting...</p>
    </div>
  );
}
