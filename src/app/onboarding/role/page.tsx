'use client';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { User, Briefcase, Shield } from 'lucide-react';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function RoleSelectionPage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.replace('/login');
        }
    }, [user, isUserLoading, router]);

    const handleRoleSelect = (role: 'student' | 'faculty' | 'admin') => {
        router.push(`/onboarding/details?role=${role}`);
    };

    if (isUserLoading || !user) {
        return <div className="flex h-screen items-center justify-center"><LoadingSpinner /></div>
    }

    return (
        <OnboardingStepLayout
            title="What is your role?"
            description="Select your role to tailor your experience."
            step={1}
            totalSteps={2}
        >
            <div className="space-y-4">
                <Button
                    variant="outline"
                    className="w-full h-20 flex justify-start items-center text-left"
                    onClick={() => handleRoleSelect('student')}
                >
                    <User className="h-6 w-6 mr-4" />
                    <div>
                        <p className="font-semibold">Student</p>
                        <p className="text-sm text-muted-foreground">Mark attendance and view your schedule.</p>
                    </div>
                </Button>
                 <Button
                    variant="outline"
                    className="w-full h-20 flex justify-start items-center text-left"
                    onClick={() => handleRoleSelect('faculty')}
                >
                    <Briefcase className="h-6 w-6 mr-4" />
                    <div>
                        <p className="font-semibold">Faculty</p>
                        <p className="text-sm text-muted-foreground">Start sessions and manage your classes.</p>
                    </div>
                </Button>
                 <Button
                    variant="outline"
                    className="w-full h-20 flex justify-start items-center text-left"
                    onClick={() => handleRoleSelect('admin')}
                >
                    <Shield className="h-6 w-6 mr-4" />
                    <div>
                        <p className="font-semibold">Administrator</p>
                        <p className="text-sm text-muted-foreground">Manage users, timetables, and system settings.</p>
                    </div>
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
