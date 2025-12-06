
'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

/**
 * This is the root page of the application.
 * The AuthGuard will handle all redirection logic based on authentication state.
 * This component just shows a loading spinner while the guard makes its decision.
 */
export default function RootRouterPage() {
    const router = useRouter();

    useEffect(() => {
        // The AuthGuard component in the layout will handle the actual redirection.
        // This is a fallback and ensures that if for some reason the page renders,
        // it doesn't stay blank. In most cases, AuthGuard will redirect before this
        // component fully mounts and renders.
        // We can add a fallback redirect here just in case.
        const timer = setTimeout(() => {
            router.replace('/landing');
        }, 500); // A small delay to allow AuthGuard to act first.
        return () => clearTimeout(timer);
    }, [router]);
  
  return (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}
