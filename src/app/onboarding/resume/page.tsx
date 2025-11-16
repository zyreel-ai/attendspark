'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import LoadingSpinner from '@/components/LoadingSpinner';
import { toast } from 'sonner';

// Helper function to check for onboarding data
const getOnboardingData = (key: string) => {
    if (typeof window === 'undefined') return null;
    const data = localStorage.getItem(key);
    if (!data) return null;
    try {
        return JSON.parse(data);
    } catch {
        return null;
    }
};


export default function ResumeOnboardingPage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();

    useEffect(() => {
        if (isUserLoading) {
            return; // Wait until user state is resolved
        }

        if (!user) {
            // No user is logged in, should not be here
            router.push('/login');
            return;
        }

        if (user.role) {
            // User has a role, they are fully onboarded
            router.push(`/${user.role}/dashboard`);
            return;
        }
        
        // This logic handles the case where a user has authenticated via phone,
        // but hasn't completed the multi-step sign-up form. We check localStorage
        // for their partial data and redirect them to the correct step.

        const studentData = getOnboardingData('student-onboarding-form');
        const facultyData = getOnboardingData('faculty-onboarding-form');
        const adminData = getOnboardingData('admin-onboarding-form');

        // Check student flow
        if (studentData && studentData.uid === user.uid) {
            if (studentData.fullName && studentData.email) { // Step 2 completed
                router.push('/signup/student/step-3');
            } else { // Only step 1 completed (phone verified)
                 router.push('/signup/student/step-2');
            }
            return;
        }
        
        // Check faculty flow
        if (facultyData && facultyData.uid === user.uid) {
            if (facultyData.fullName && facultyData.email) { // Step 2 completed
                router.push('/signup/faculty/step-3');
            } else { // Only step 1 completed
                router.push('/signup/faculty/step-2');
            }
            return;
        }

        // Check admin flow
        if (adminData && adminData.uid === user.uid) {
             if (adminData.fullName && adminData.email) { // Step 2 completed
                router.push('/signup/admin/step-3');
            } else { // Only step 1 completed
                router.push('/signup/admin/step-2');
            }
            return;
        }

        // Fallback: User is authenticated but has no role and no VALID local storage data.
        // This can happen if they close the browser mid-signup.
        toast.error("Your previous session was incomplete. Please select your role to continue your sign up.");
        // Clear any potentially corrupted local storage
        localStorage.removeItem('student-onboarding-form');
        localStorage.removeItem('faculty-onboarding-form');
        localStorage.removeItem('admin-onboarding-form');
        router.push('/signup');

    }, [user, isUserLoading, router]);

    return (
        <div className="flex min-h-screen flex-col items-center justify-center">
            <LoadingSpinner />
            <p className="mt-4 text-muted-foreground">Resuming your session...</p>
        </div>
    );
}
