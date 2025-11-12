'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function FacultyProfilePage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/');
        } else if (user && user.role !== 'faculty') {
            router.push(`/${user.role}/dashboard`);
        }
    }, [user, isUserLoading, router]);

    if (isUserLoading || !user) {
        return <div className="flex min-h-screen items-center justify-center"><p>Loading...</p></div>;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8">
                <Card>
                    <CardHeader>
                        <CardTitle>My Profile</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p><strong>Name:</strong> {user.displayName || 'N/A'}</p>
                        <p><strong>Email:</strong> {user.email || 'N/A'}</p>
                        <p><strong>Role:</strong> {user.role}</p>
                    </CardContent>
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}
