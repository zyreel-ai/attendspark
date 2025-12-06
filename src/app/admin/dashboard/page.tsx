'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

// This is a fallback/redirect component for the generic /admin route.
// The AuthGuard should redirect admins to their specific dashboard
// (e.g., /principal/dashboard) before this page is ever reached.
// If an Accounts Clerk lands here, it could be their main dashboard.
export default function AdminDashboardRedirect() {
  const router = useRouter();
  
  // For now, we assume the generic admin is an Accounts Clerk and this is their dashboard.
  // We can build out the Fee Dashboard here in the next step.

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Fee Management Dashboard</h1>
        <p className="text-muted-foreground mt-2">This dashboard is under construction.</p>
        <p className="text-muted-foreground">Use the navigation to manage Fee Plans and Users.</p>
      </div>
    </div>
  );
}
