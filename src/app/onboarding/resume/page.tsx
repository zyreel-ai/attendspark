'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import LoadingSpinner from '@/components/LoadingSpinner';

// This page is now a simple redirect handler.
// If a user lands here, it means they have an incomplete profile.
// The `useUser` hook will automatically detect their `incomplete` status
// and should redirect them to the appropriate onboarding flow.
// If for any reason they land here with a complete profile,
// they are sent to their dashboard.
export default function ResumeOnboardingPage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();

    useEffect(() => {
        if (isUserLoading) {
            return; // Wait until user state is resolved
        }

        if (!user) {
            router.push('/login');
            return;
        }

        if (user.role) {
            router.push(`/${user.role}/dashboard`);
            return;
        }
        
        // If status is incomplete but we don't have a specific flow,
        // send them to the initial sign up role selection.
        router.push('/signup');

    }, [user, isUserLoading, router]);
    
    return (
        <div className="flex min-h-screen flex-col items-center justify-center">
            <LoadingSpinner />
            <p className="mt-4 text-muted-foreground">Resuming your session...</p>
        </div>
    );
}
