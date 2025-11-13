'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, Briefcase, Shield } from 'lucide-react';
import Header from '@/components/Header';

export default function RoleSelectionPage() {
    const router = useRouter();

    const handleRoleSelection = (role: string) => {
        router.push(`/signup/${role}`);
    };

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex flex-1 flex-col items-center justify-center p-4">
                <Card className="w-full max-w-md animate-slideUpAndFade bg-card/60 backdrop-blur-xl">
                    <CardHeader className="text-center">
                        <CardTitle className="text-xl pt-2">Join AttendSpark</CardTitle>
                        <CardDescription>
                            First, tell us who you are. Choose your role to get started.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <Button
                            variant="outline"
                            size="lg"
                            className="w-full justify-start h-14 text-left"
                            onClick={() => handleRoleSelection('student')}
                        >
                            <User className="mr-4 h-6 w-6" />
                            <div>
                                <p className="font-semibold">I am a Student</p>
                                <p className="text-xs text-muted-foreground">Join classes and track your attendance.</p>
                            </div>
                        </Button>
                        <Button
                            variant="outline"
                            size="lg"
                            className="w-full justify-start h-14 text-left"
                            onClick={() => handleRoleSelection('faculty')}
                        >
                            <Briefcase className="mr-4 h-6 w-6" />
                            <div>
                                <p className="font-semibold">I am a Faculty Member</p>
                                <p className="text-xs text-muted-foreground">Manage classes and take attendance.</p>
                            </div>
                        </Button>
                        <Button
                            variant="outline"
                            size="lg"
                            className="w-full justify-start h-14 text-left"
                            onClick={() => handleRoleSelection('admin')}
                        >
                            <Shield className="mr-4 h-6 w-6" />
                            <div>
                                <p className="font-semibold">I am an Administrator</p>
                                <p className="text-xs text-muted-foreground">Oversee the entire campus system.</p>
                            </div>
                        </Button>
                    </CardContent>
                    <div className="mb-4 mt-2 text-center text-sm">
                        Already have an account?{' '}
                        <Link href="/login" className="underline">
                            Sign in
                        </Link>
                    </div>
                </Card>
            </main>
        </div>
    );
}
