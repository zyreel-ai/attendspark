'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Briefcase, Shield, ArrowRight } from 'lucide-react';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';


export default function RoleSelectionPage() {
    const router = useRouter();

    const handleRoleSelection = (role: string) => {
        router.push(`/signup/${role}`);
    };

    const roles = [
        {
            role: 'student',
            icon: <User className="h-8 w-8 text-white" />,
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
    ]

    return (
        <OnboardingStepLayout
            title="Join AttendSpark"
            description="First, tell us who you are. Choose your role to get started."
            step={1}
            totalSteps={2}
            onBack={() => router.push('/')}
        >
            <CardContent className="p-0 grid gap-4">
                {roles.map((roleInfo) => (
                    <div
                        key={roleInfo.role}
                        onClick={() => handleRoleSelection(roleInfo.role)}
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
            <div className="mt-4 text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link href="/login" className="underline text-primary/90 hover:text-primary">
                    Sign in
                </Link>
            </div>
        </OnboardingStepLayout>
    );
}
