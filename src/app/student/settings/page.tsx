
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import LoadingSpinner from '@/components/LoadingSpinner';

// This page is now deprecated. Its functionality has been merged into the new
// `src/app/student/profile/page.tsx`. This component now just redirects users
// to the new, consolidated page to ensure old bookmarks or links don't break.
export default function DeprecatedStudentSettingsPage() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/student/profile');
    }, [router]);

    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center">
            <LoadingSpinner />
            <p className="mt-4 text-muted-foreground">Redirecting to your profile...</p>
        </div>
    );
}
