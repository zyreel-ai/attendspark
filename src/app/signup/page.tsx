
'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Briefcase, Shield, ArrowRight, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';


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
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
             <div className="absolute inset-0 aurora-background"></div>
            <Card className="w-full max-w-md animate-slideUpAndFade z-10 shadow-lg">
                <CardHeader>
                    <div className="flex justify-between items-center mb-2">
                        <Button variant="ghost" size="sm" onClick={() => router.push('/login')} className="disabled:opacity-50">
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Login
                        </Button>
                    </div>
                    <CardTitle className="text-xl pt-2">Create an Account</CardTitle>
                    <CardDescription>First, tell us who you are. Choose your role to get started.</CardDescription>
                </CardHeader>
                <CardContent className="p-6 pt-0 grid gap-4">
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
            </Card>
        </main>
    );
}
