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

        // Check local storage for incomplete onboarding data for each role
        const studentData = getOnboardingData('student-onboarding-form');
        const facultyData = getOnboardingData('faculty-onboarding-form');
        const adminData = getOnboardingData('admin-onboarding-form');

        // Check student flow
        if (studentData && studentData.uid === user.uid) {
            if (studentData.dateOfBirth) { // Step 3 is complete
                router.push('/signup/student/step-4');
            } else if (studentData.email) { // Step 2 is complete
                router.push('/signup/student/step-3');
            } else { // Only step 1 is complete
                 router.push('/signup/student/step-2');
            }
            return;
        }
        
        // Check faculty flow
        if (facultyData && facultyData.uid === user.uid) {
            if (facultyData.dateOfBirth) { // Step 3 is complete
                router.push('/signup/faculty/step-4');
            } else if (facultyData.email) { // Step 2 is complete
                router.push('/signup/faculty/step-3');
            } else { // Only step 1 is complete
                router.push('/signup/faculty/step-2');
            }
            return;
        }

        // Check admin flow
        if (adminData && adminData.uid === user.uid) {
             if (adminData.dateOfBirth) { // Step 3 is complete
                router.push('/signup/admin/step-4');
            } else if (adminData.email) { // Step 2 is complete
                router.push('/signup/admin/step-3');
            } else { // Only step 1 is complete
                router.push('/signup/admin/step-2');
            }
            return;
        }

        // Fallback: User is authenticated but has no role and no valid local storage data.
        // This could happen if they cleared their cache or something went wrong.
        // Guide them back to the start to ensure a clean onboarding flow.
        toast.error("Your previous session was incomplete. Please select your role to continue.");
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
