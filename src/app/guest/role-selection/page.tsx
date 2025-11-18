
'use client';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Briefcase, Shield, ArrowRight } from 'lucide-react';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function GuestRoleSelectionPage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();

    useEffect(() => {
        // If user is logged in with a real, non-guest role, get them out of the guest area.
        if (!isUserLoading && user && user.role && user.role !== 'guest') {
            router.push(`/${user.role}/dashboard`);
        }
        // If user is not logged in at all, send to login.
         if (!isUserLoading && !user) {
            router.push('/login');
        }
    }, [user, isUserLoading, router]);

    const handleRoleSelection = (role: string) => {
        sessionStorage.setItem('guestRole', role);
        router.push(`/${role}/dashboard`);
    };

    const roles = [
        {
            role: 'student',
            icon: <User className="h-8 w-8 text-white" />,
            title: 'Explore as a Student',
            description: 'View a demo timetable and attendance stats.',
            gradient: 'from-blue-500 to-cyan-400'
        },
        {
            role: 'faculty',
            icon: <Briefcase className="h-8 w-8 text-white" />,
            title: 'Explore as a Faculty Member',
            description: 'See how to manage classes and view analytics.',
            gradient: 'from-green-500 to-emerald-400'
        },
        {
            role: 'admin',
            icon: <Shield className="h-8 w-8 text-white" />,
            title: 'Explore as an Administrator',
            description: 'Get an overview of campus-wide management tools.',
            gradient: 'from-purple-500 to-indigo-400'
        }
    ];

    if (isUserLoading || !user) {
        return (
             <div className="flex min-h-screen flex-col items-center justify-center">
                <LoadingSpinner />
                <p className="mt-4 text-muted-foreground">Loading Guest Session...</p>
            </div>
        )
    }
    
    // Final check for authenticated users with roles.
    if (user.role && user.role !== 'guest') {
         return (
             <div className="flex min-h-screen flex-col items-center justify-center">
                <LoadingSpinner />
                <p className="mt-4 text-muted-foreground">Redirecting...</p>
            </div>
        )
    }

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
             <div className="absolute inset-0 aurora-background"></div>
            <Card className="w-full max-w-md animate-slideUpAndFade z-10 shadow-lg bg-card/80">
                <CardHeader className="text-center">
                    <CardTitle className="text-xl pt-2">Welcome, Guest!</CardTitle>
                    <CardDescription>
                        You're in demo mode. Choose a role to explore the app's features.
                    </CardDescription>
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
