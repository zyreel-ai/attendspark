
'use client';
import LoadingSpinner from '@/components/LoadingSpinner';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// This is the root page.
// The AuthGuard in the layout will handle redirecting the user to the appropriate page.
// This component provides a fallback loading state.
export default function RootPage() {
    const router = useRouter();

    useEffect(() => {
        // Fallback redirect in case AuthGuard has issues or is delayed.
        // This ensures the user is never stuck on a blank loading screen.
        router.replace('/landing');
    }, [router]);

    return (
        <div className="flex h-screen w-full items-center justify-center">
            <LoadingSpinner />
        </div>
    );
}
