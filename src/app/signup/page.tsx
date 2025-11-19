
'use client';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, Briefcase, Shield } from 'lucide-react';
import LoadingSpinner from '@/components/LoadingSpinner';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';

const roles = [
    { 
        name: 'student', 
        title: 'Student', 
        description: 'Mark attendance and view your schedule.', 
        icon: <User className="h-8 w-8" />,
        color: 'border-blue-500 hover:bg-blue-500/10'
    },
    { 
        name: 'faculty', 
        title: 'Faculty', 
        description: 'Start sessions and manage your classes.', 
        icon: <Briefcase className="h-8 w-8" />,
        color: 'border-green-500 hover:bg-green-500/10'
    },
    { 
        name: 'admin', 
        title: 'Administrator', 
        description: 'Manage users, timetables, and settings.', 
        icon: <Shield className="h-8 w-8" />,
        color: 'border-purple-500 hover:bg-purple-500/10'
    }
]

export default function RoleSelectionPage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();

    useEffect(() => {
        if (!isUserLoading && user) {
            // If user is already logged in, redirect them away from signup.
            router.replace('/');
        }
    }, [user, isUserLoading, router]);

    const handleRoleSelect = (role: 'student' | 'faculty' | 'admin') => {
        router.push(`/signup/${role}`);
    };

    if (isUserLoading) {
        return <div className="flex h-screen items-center justify-center"><LoadingSpinner /></div>
    }
    
    // This is a special case. The signup page can be considered the first step of onboarding.
    return (
        <OnboardingStepLayout
            title="Join AttendSpark"
            description="First, tell us who you are. This helps us tailor your experience."
            step={1}
            totalSteps={2}
        >
            <div className="space-y-4">
                {roles.map((role) => (
                    <button
                        key={role.name}
                        className={cn(
                            "w-full h-24 flex justify-start items-center text-left p-4 rounded-lg border-2 transition-all",
                            role.color
                        )}
                        onClick={() => handleRoleSelect(role.name as any)}
                    >
                        <div className="mr-4">{role.icon}</div>
                        <div>
                            <p className="font-semibold text-lg">{role.title}</p>
                            <p className="text-sm text-muted-foreground">{role.description}</p>
                        </div>
                    </button>
                ))}
            </div>
            <div className="mt-6 text-center text-sm">
                Already have an account?{' '}
                <Link href="/login" className="font-semibold text-primary hover:underline">
                    Log In
                </Link>
            </div>
        </OnboardingStepLayout>
    );
}
