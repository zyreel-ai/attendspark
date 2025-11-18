'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft } from 'lucide-react';

const mockUser = {
    uid: 'mock_admin_id',
    displayName: 'Admin',
    email: 'admin@example.com',
};

interface AdminProfile {
    collegeName?: string;
    adminID?: string;
    department?: string;
    designation?: string;
    officeContact?: string;
    officialEmail?: string;
    address?: string;
    dateOfBirth?: string;
    gender?: string;
    fullName?: string;
}

function ProfileSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 p-4 md:p-8">
                <Card className="w-full max-w-lg mx-auto">
                    <CardHeader>
                        <Skeleton className="h-8 w-32" />
                        <Skeleton className="h-4 w-48" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                        </div>
                    </CardContent>
                     <CardFooter>
                        <Skeleton className="h-10 w-24 ml-auto" />
                    </CardFooter>
                </Card>
            </main>
        </div>
    )
}


export default function AdminProfilePage() {
    const router = useRouter();
    const firestore = useFirestore();
    
    const adminDocRef = useMemo(() => {
        if (!firestore) return null;
        // Fetching from the main users collection now
        return doc(firestore, 'users', mockUser.uid);
    }, [firestore]);

    const { data: adminProfile, isLoading: isProfileLoading } = useDoc<AdminProfile>(adminDocRef);

    if (isProfileLoading || !adminProfile) {
        return <ProfileSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                 <Card className="w-full max-w-lg mx-auto">
                    <CardHeader>
                        <div>
                            <CardTitle>My Profile</CardTitle>
                            <CardDescription>Your personal and administrative information.</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                         <div className="space-y-6">
                            <div className="space-y-4">
                                <h4 className="font-semibold text-lg">Personal Details</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                    <div><span className="font-medium">Name:</span> {adminProfile.fullName || mockUser.displayName}</div>
                                    <div><span className="font-medium">Email:</span> {adminProfile.officialEmail || mockUser.email}</div>
                                    <div><span className="font-medium">Date of Birth:</span> {adminProfile.dateOfBirth || 'N/A'}</div>
                                    <div><span className="font-medium">Gender:</span> {adminProfile.gender || 'N/A'}</div>
                                    <div className="col-span-2"><span className="font-medium">Address:</span> {adminProfile.address || 'N/A'}</div>
                                </div>
                            </div>
                            <div className="space-y-4">
                                 <h4 className="font-semibold text-lg">Administrative Details</h4>
                                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                    <div><span className="font-medium">College:</span> {adminProfile.collegeName || 'N/A'}</div>
                                    <div><span className="font-medium">Admin ID:</span> {adminProfile.adminID || 'N/A'}</div>
                                    <div><span className="font-medium">Department:</span> {adminProfile.department || 'N/A'}</div>
                                    <div><span className="font-medium">Designation:</span> {adminProfile.designation || 'N/A'}</div>
                                    <div><span className="font-medium">Office Contact:</span> {adminProfile.officeContact || 'N/A'}</div>
                                    <div><span className="font-medium">Official Email:</span> {adminProfile.officialEmail || 'N/A'}</div>
                                 </div>
                            </div>
                        </div>
                    </CardContent>
                     <CardFooter className="flex justify-end">
                        <Button variant="outline" onClick={() => router.push('/')}>Go to Role Selection</Button>
                    </CardFooter>
                </Card>
            </main>
        </div>
    );
}
