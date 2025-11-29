
'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore, useDoc, useUser, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { signOut } from 'firebase/auth';

interface AdminProfile {
    collegeName?: string;
    adminId?: string;
    department?: string;
    designation?: string;
    officeContact?: string;
    officialEmail?: string;
    address?: string;
    dateOfBirth?: string;
    gender?: string;
    fullName?: string;
    name?: string;
    email?: string;
}

function ProfileSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 p-4 md:p-8 animate-pulse">
                <Card className="w-full max-w-2xl mx-auto">
                    <CardHeader>
                        <Skeleton className="h-8 w-48" />
                        <Skeleton className="h-5 w-64 mt-2" />
                    </CardHeader>
                    <CardContent className="space-y-8 pt-6">
                        <div className="space-y-4">
                            <Skeleton className="h-7 w-32" />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <Skeleton className="h-6 w-full" />
                                <Skeleton className="h-6 w-full" />
                                <Skeleton className="h-6 w-full" />
                                <Skeleton className="h-6 w-full" />
                                <Skeleton className="h-6 w-full col-span-2" />
                            </div>
                        </div>
                        <div className="space-y-4">
                            <Skeleton className="h-7 w-40" />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <Skeleton className="h-6 w-full" />
                                <Skeleton className="h-6 w-full" />
                                <Skeleton className="h-6 w-full" />
                                <Skeleton className="h-6 w-full" />
                                <Skeleton className="h-6 w-full" />
                                <Skeleton className="h-6 w-full" />
                            </div>
                        </div>
                    </CardContent>
                     <CardFooter className="flex justify-end pt-6">
                        <Skeleton className="h-10 w-24" />
                    </CardFooter>
                </Card>
            </main>
        </div>
    )
}


export default function AdminProfilePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();
    const { user, isUserLoading } = useUser();
    
    const adminDocRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'users', user.uid);
    }, [firestore, user]);

    const { data: adminProfile, isLoading: isProfileLoading } = useDoc<AdminProfile>(adminDocRef);

    const handleLogout = () => {
        if (!auth) return;
        signOut(auth).then(() => {
            router.push('/login');
        });
    }

    if (isUserLoading || isProfileLoading || !adminProfile) {
        return <ProfileSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <h1 className="text-2xl font-semibold mb-4">My Profile</h1>
                 <Card className="w-full max-w-2xl mx-auto animate-slideUpAndFade">
                    <CardHeader>
                        <div>
                            <CardTitle className="text-xl">Admin Profile</CardTitle>
                            <CardDescription>Your personal and administrative information.</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                         <div className="space-y-6">
                            <div className="space-y-4">
                                <h4 className="font-semibold text-lg">Personal Details</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                    <div><span className="font-medium">Name:</span> {adminProfile.name || user?.displayName || 'N/A'}</div>
                                    <div><span className="font-medium">Email:</span> {adminProfile.email || user?.email || 'N/A'}</div>
                                    <div><span className="font-medium">Date of Birth:</span> {adminProfile.dateOfBirth || 'N/A'}</div>
                                    <div><span className="font-medium">Gender:</span> {adminProfile.gender || 'N/A'}</div>
                                    <div className="col-span-2"><span className="font-medium">Address:</span> {adminProfile.address || 'N/A'}</div>
                                </div>
                            </div>
                            <div className="space-y-4">
                                 <h4 className="font-semibold text-lg">Administrative Details</h4>
                                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                    <div><span className="font-medium">College:</span> {adminProfile.collegeName || 'N/A'}</div>
                                    <div><span className="font-medium">Admin ID:</span> {adminProfile.adminId || 'N/A'}</div>
                                    <div><span className="font-medium">Department:</span> {adminProfile.department || 'N/A'}</div>
                                    <div><span className="font-medium">Designation:</span> {adminProfile.designation || 'N/A'}</div>
                                    <div><span className="font-medium">Office Contact:</span> {adminProfile.officeContact || 'N/A'}</div>
                                    <div><span className="font-medium">Official Email:</span> {adminProfile.officialEmail || 'N/A'}</div>
                                 </div>
                            </div>
                        </div>
                    </CardContent>
                     <CardFooter className="flex justify-end">
                        <Button variant="outline" onClick={handleLogout}>Logout</Button>
                    </CardFooter>
                </Card>
            </main>
        </div>
    );
}
