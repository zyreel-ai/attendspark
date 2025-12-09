
'use client';
import LoadingSpinner from '@/components/LoadingSpinner';

/**
 * This is the root page of the application.
 * The AuthGuard will handle all redirection logic based on authentication state.
 * This component just shows a loading spinner while the guard makes its decision.
 */
export default function RootRouterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}
