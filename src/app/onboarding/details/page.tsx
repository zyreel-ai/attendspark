// This file is deprecated and will be removed.
// The new onboarding flow uses /onboarding/personal-details and /onboarding/role-details.
// This file is kept to prevent breaking changes during transition, but it should be deleted.
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function DeprecatedOnboardingDetailsPage() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/onboarding/personal-details');
    }, [router]);

    return (
        <div className="flex min-h-screen w-full items-center justify-center">
            <LoadingSpinner />
            <p className="mt-4 text-muted-foreground">Redirecting to the new onboarding flow...</p>
        </div>
    )
}
