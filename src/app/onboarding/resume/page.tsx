'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import LoadingSpinner from '@/components/LoadingSpinner';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User as UserIcon, Briefcase, Shield, ArrowRight } from 'lucide-react';
import { useStudentOnboarding } from '@/context/StudentOnboardingContext';
import { useFacultyOnboarding } from '@/context/FacultyOnboardingContext';
import { useAdminOnboarding } from '@/context/AdminOnboardingContext';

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
    const { updateFormData: updateStudentData } = useStudentOnboarding();
    const { updateFormData: updateFacultyData } = useFacultyOnboarding();
    const { updateFormData: updateAdminData } = useAdminOnboarding();
    const [lookupComplete, setLookupComplete] = useState(false);

    useEffect(() => {
        if (isUserLoading) {
            return; // Wait until user state is resolved
        }

        if (!user) {
            router.push('/login');
            return;
        }

        if (user.role) {
            router.push(`/${user.role}/dashboard`);
            return;
        }
        
        const studentData = getOnboardingData('student-onboarding-form');
        if (studentData && studentData.uid === user.uid) {
            if (studentData.fullName && studentData.email) {
                router.push('/signup/student/step-3');
            } else {
                 router.push('/signup/student/step-2');
            }
            return;
        }
        
        const facultyData = getOnboardingData('faculty-onboarding-form');
        if (facultyData && facultyData.uid === user.uid) {
            if (facultyData.fullName && facultyData.email) {
                router.push('/signup/faculty/step-3');
            } else {
                router.push('/signup/faculty/step-2');
            }
            return;
        }

        const adminData = getOnboardingData('admin-onboarding-form');
        if (adminData && adminData.uid === user.uid) {
             if (adminData.fullName && adminData.email) {
                router.push('/signup/admin/step-3');
            } else {
                router.push('/signup/admin/step-2');
            }
            return;
        }
        
        setLookupComplete(true);

    }, [user, isUserLoading, router]);
    
    const handleRoleSelection = (role: 'student' | 'faculty' | 'admin') => {
        if (!user) {
            toast.error("Session not found. Please log in again.");
            router.push('/login');
            return;
        }
        const commonData = {
            uid: user.uid,
            phoneNumber: user.phoneNumber || undefined,
            isPhoneVerified: true,
        };

        if (role === 'student') {
            updateStudentData(commonData);
            router.push('/signup/student/step-2');
        } else if (role === 'faculty') {
            updateFacultyData(commonData);
            router.push('/signup/faculty/step-2');
        } else if (role === 'admin') {
            updateAdminData(commonData);
            router.push('/signup/admin/step-2');
        }
    };

    const roles = [
        {
            role: 'student',
            icon: <UserIcon className="h-8 w-8 text-white" />,
            title: 'I am a Student',
            description: 'Join classes and track your attendance.',
            gradient: 'from-blue-500 to-cyan-400'
        },
        {
            role: 'faculty',
            icon: <Briefcase className="h-8 w-8 text-white" />,
            title: 'I am a Faculty Member',
            description: 'Manage classes and take attendance.',
            gradient: 'from-green-500 to-emerald-400'
        },
        {
            role: 'admin',
            icon: <Shield className="h-8 w-8 text-white" />,
            title: 'I am an Administrator',
            description: 'Oversee the entire campus system.',
            gradient: 'from-purple-500 to-indigo-400'
        }
    ];
    
    if (!lookupComplete || !user) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center">
                <LoadingSpinner />
                <p className="mt-4 text-muted-foreground">Resuming your session...</p>
            </div>
        );
    }
    
    return (
         <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
            <div className="absolute inset-0 aurora-background"></div>
            <Card className="w-full max-w-md animate-slideUpAndFade z-10 shadow-lg">
                <CardHeader className="text-center">
                    <CardTitle className="text-xl pt-2">Incomplete Sign-Up</CardTitle>
                    <CardDescription>
                       Your previous session was not completed. Please select your role to continue your sign up.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                     {roles.map((roleInfo) => (
                        <div
                            key={roleInfo.role}
                            onClick={() => handleRoleSelection(roleInfo.role as 'student'|'faculty'|'admin')}
                            className={`group relative rounded-lg p-5 flex items-center space-x-4 cursor-pointer transition-all duration-300 ease-in-out overflow-hidden bg-gradient-to-br ${roleInfo.gradient} shadow-lg hover:shadow-2xl hover:-translate-y-1`}
                        >
                            <div className="flex-shrink-0">
                                {roleInfo.icon}
                            </div>
                            <div className="flex-1">
                                <p className="font-semibold text-white text-base">{roleInfo.title}</p>
                                <p className="text-xs text-white/80">{roleInfo.description}</p>
                            </div>
                             <div className="absolute right-5 opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-0 translate-x-2 duration-300">
                                <ArrowRight className="h-6 w-6 text-white"/>
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>
        </main>
    );
}
