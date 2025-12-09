'use client';
import LoadingSpinner from '@/components/LoadingSpinner';

// This is the root page.
// The AuthGuard in the layout will handle redirecting the user to the appropriate page.
// This component provides a fallback loading state.
export default function RootPage() {
    return (
        <div className="flex h-screen w-full items-center justify-center">
            <LoadingSpinner />
        </div>
    );
}
