
'use client';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Briefcase, Shield, ArrowRight } from 'lucide-react';

export default function RoleSelectionPage() {
    const router = useRouter();

    const handleRoleSelection = (role: string) => {
        router.push(`/${role}/dashboard`);
    };

    const roles = [
        {
            role: 'student',
            icon: <User className="h-8 w-8 text-white" />,
            title: 'View as Student',
            description: 'Go to the student dashboard and features.',
            gradient: 'from-blue-500 to-cyan-400'
        },
        {
            role: 'faculty',
            icon: <Briefcase className="h-8 w-8 text-white" />,
            title: 'View as Faculty',
            description: 'Go to the faculty dashboard and features.',
            gradient: 'from-green-500 to-emerald-400'
        },
        {
            role: 'admin',
            icon: <Shield className="h-8 w-8 text-white" />,
            title: 'View as Administrator',
            description: 'Go to the admin dashboard and features.',
            gradient: 'from-purple-500 to-indigo-400'
        }
    ];

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
             <div className="absolute inset-0 aurora-background"></div>
            <Card className="w-full max-w-md animate-slideUpAndFade z-10 shadow-2xl bg-card/80 backdrop-blur-sm">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl pt-2">AttendSpark</CardTitle>
                    <CardDescription>The Modern Attendance Platform</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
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
