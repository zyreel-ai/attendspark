'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, Briefcase, Shield } from 'lucide-react';

export default function RoleSelectionPage() {
    const router = useRouter();

    const handleRoleSelection = (role: string) => {
        router.push(`/signup/${role}`);
    };

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-gray-900 text-white p-4 relative overflow-hidden">
             <div className="absolute inset-0 aurora-background"></div>
            <Card className="w-full max-w-md animate-slideUpAndFade bg-gray-900/40 border-gray-700 backdrop-blur-lg z-10">
                <CardHeader className="text-center">
                    <CardTitle className="text-xl pt-2">Join AttendSpark</CardTitle>
                    <CardDescription className="text-gray-300">
                        First, tell us who you are. Choose your role to get started.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                    <Button
                        variant="outline"
                        size="lg"
                        className="w-full justify-start h-14 text-left bg-white/5 hover:bg-white/10 border-gray-700"
                        onClick={() => handleRoleSelection('student')}
                    >
                        <User className="mr-4 h-6 w-6" />
                        <div>
                            <p className="font-semibold">I am a Student</p>
                            <p className="text-xs text-gray-400">Join classes and track your attendance.</p>
                        </div>
                    </Button>
                    <Button
                        variant="outline"
                        size="lg"
                        className="w-full justify-start h-14 text-left bg-white/5 hover:bg-white/10 border-gray-700"
                        onClick={() => handleRoleSelection('faculty')}
                    >
                        <Briefcase className="mr-4 h-6 w-6" />
                        <div>
                            <p className="font-semibold">I am a Faculty Member</p>
                            <p className="text-xs text-gray-400">Manage classes and take attendance.</p>
                        </div>
                    </Button>
                    <Button
                        variant="outline"
                        size="lg"
                        className="w-full justify-start h-14 text-left bg-white/5 hover:bg-white/10 border-gray-700"
                        onClick={() => handleRoleSelection('admin')}
                    >
                        <Shield className="mr-4 h-6 w-6" />
                        <div>
                            <p className="font-semibold">I am an Administrator</p>
                            <p className="text-xs text-gray-400">Oversee the entire campus system.</p>
                        </div>
                    </Button>
                </CardContent>
                <div className="mb-4 mt-2 text-center text-sm text-gray-400">
                    Already have an account?{' '}
                    <Link href="/login" className="underline text-primary/90 hover:text-primary">
                        Sign in
                    </Link>
                </div>
            </Card>
        </main>
    );
}
