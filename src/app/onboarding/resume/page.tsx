'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useAuth } from '@/firebase';
import LoadingSpinner from '@/components/LoadingSpinner';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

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
    const auth = useAuth();
    const { user, isUserLoading } = useUser();
    const [lookupComplete, setLookupComplete] = useState(false);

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
        if (studentData && studentData.uid === user.uid) {
            if (studentData.fullName && studentData.email) { // Step 2 completed
                router.push('/signup/student/step-3');
            } else { // Only step 1 completed (phone verified)
                 router.push('/signup/student/step-2');
            }
            return;
        }
        
        const facultyData = getOnboardingData('faculty-onboarding-form');
        if (facultyData && facultyData.uid === user.uid) {
            if (facultyData.fullName && facultyData.email) { // Step 2 completed
                router.push('/signup/faculty/step-3');
            } else { // Only step 1 completed
                router.push('/signup/faculty/step-2');
            }
            return;
        }

        const adminData = getOnboardingData('admin-onboarding-form');
        if (adminData && adminData.uid === user.uid) {
             if (adminData.fullName && adminData.email) { // Step 2 completed
                router.push('/signup/admin/step-3');
            } else { // Only step 1 completed
                router.push('/signup/admin/step-2');
            }
            return;
        }

        // Fallback: User is authenticated but has no valid local storage data.
        // This indicates the user has an incomplete session but we don't know the role.
        setLookupComplete(true);

    }, [user, isUserLoading, router]);
    
    const handleRestart = async () => {
        if (!auth) {
            toast.error("An unexpected error occurred. Please refresh the page.");
            return;
        }
        // Log out the user to clear the 'incomplete' state
        await auth.signOut();
        // Clear any potentially corrupted local storage
        localStorage.removeItem('student-onboarding-form');
        localStorage.removeItem('faculty-onboarding-form');
        localStorage.removeItem('admin-onboarding-form');
        // Redirect to the start of the signup flow
        router.push('/signup');
    };
    
    const handleGoBack = async () => {
        if (!auth) {
            toast.error("An unexpected error occurred. Please refresh the page.");
            return;
        }
        await auth.signOut();
        router.push('/login');
    };
    
    // While waiting for user data or redirection logic to complete
    if (!lookupComplete) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center">
                <LoadingSpinner />
                <p className="mt-4 text-muted-foreground">Resuming your session...</p>
            </div>
        );
    }
    
    // Render the fallback UI if lookup is complete but no redirect has happened
    return (
         <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
            <div className="absolute inset-0 aurora-background"></div>
            <Card className="w-full max-w-md animate-slideUpAndFade z-10 shadow-lg">
                <CardHeader className="text-center">
                    <CardTitle className="text-xl pt-2">Incomplete Sign-Up</CardTitle>
                    <CardDescription>
                       Your previous sign-up session was not completed. To continue, please select your role again.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                    <Button onClick={handleRestart} className="w-full">
                        Select Role & Continue
                    </Button>
                    <Button variant="outline" onClick={handleGoBack} className="w-full">
                        Go Back to Sign In
                    </Button>
                </CardContent>
            </Card>
        </main>
    );
}
