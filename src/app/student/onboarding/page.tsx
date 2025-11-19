// This file is deprecated and will be removed.
// The new onboarding flow uses /onboarding/security.
// This file is kept to prevent breaking changes during transition, but it should be deleted.
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function DeprecatedStudentOnboardingPage() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/onboarding/security');
    }, [router]);

    return (
        <div className="flex min-h-screen w-full items-center justify-center">
            <LoadingSpinner />
            <p className="mt-4 text-muted-foreground">Redirecting to the new security setup...</p>
        </div>
    )
}
