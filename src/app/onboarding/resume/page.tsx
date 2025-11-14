'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import LoadingSpinner from '@/components/LoadingSpinner';
import { toast } from 'sonner';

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

        // Check local storage for incomplete onboarding data
        const studentData = localStorage.getItem('student-onboarding-form');
        const facultyData = localStorage.getItem('faculty-onboarding-form');
        const adminData = localStorage.getItem('admin-onboarding-form');
        
        let found = false;

        // The logic checks for the most "complete" form first.
        // It's unlikely a user is in multiple flows, but this handles it.
        if (studentData) {
            const data = JSON.parse(studentData);
            if (data.uid === user.uid) {
                found = true;
                if (!data.dateOfBirth) router.push('/signup/student/step-3');
                else router.push('/signup/student/step-4');
                return;
            } else if (data.isPhoneVerified) {
                found = true;
                router.push('/signup/student/step-2');
                return;
            }
        }
        
        if (facultyData) {
            const data = JSON.parse(facultyData);
            if (data.uid === user.uid) {
                found = true;
                if (!data.dateOfBirth) router.push('/signup/faculty/step-3');
                else router.push('/signup/faculty/step-4');
                return;
            } else if (data.isPhoneVerified) {
                found = true;
                router.push('/signup/faculty/step-2');
                return;
            }
        }

        if (adminData) {
             const data = JSON.parse(adminData);
             if (data.uid === user.uid) {
                found = true;
                if (!data.dateOfBirth) router.push('/signup/admin/step-3');
                else router.push('/signup/admin/step-4');
                return;
            } else if (data.isPhoneVerified) {
                found = true;
                router.push('/signup/admin/step-2');
                return;
            }
        }

        if (!found) {
            // This is a fallback. The user is authenticated but has no role and no
            // local storage data. They need to start the role selection again.
            toast.error("Your previous session was incomplete. Please select your role to continue.");
            router.push('/signup');
        }

    }, [user, isUserLoading, router]);

    return (
        <div className="flex min-h-screen flex-col items-center justify-center">
            <LoadingSpinner />
            <p className="mt-4 text-muted-foreground">Resuming your session...</p>
        </div>
    );
}
