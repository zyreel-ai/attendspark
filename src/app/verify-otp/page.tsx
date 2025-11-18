
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import LoadingSpinner from '@/components/LoadingSpinner';

// This page is no longer used in the email/password flow.
// It redirects any users who land here to the login page.
export default function VerifyOtpRedirectPage() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/login');
    }, [router]);

    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background">
             <LoadingSpinner />
             <p className="mt-4 text-muted-foreground">Redirecting...</p>
        </div>
    );
}
