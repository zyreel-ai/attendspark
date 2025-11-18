
'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Settings } from 'lucide-react';
import Link from 'next/link';

interface StudentProfile {
    collegeName?: string;
    studentID?: string;
    department?: string;
    year?: string;
    semester?: number;
    section?: string;
    admissionYear?: number;
    address?: string;
    dateOfBirth?: string;
    gender?: string;
    fullName?: string;
    email?: string;
    name?: string;
}

const mockUser = {
    uid: 'mock_student_id',
    displayName: 'Student',
    email: 'student@example.com',
};

function ProfileSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 p-4 md:p-8 animate-pulse">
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

export default function StudentProfilePage() {
    const router = useRouter();
    const firestore = useFirestore();

    const studentDocRef = useMemo(() => {
        if (!firestore) return null;
        return doc(firestore, 'users', mockUser.uid);
    }, [firestore]);

    const { data: studentProfile, isLoading: isProfileLoading } = useDoc<StudentProfile>(studentDocRef);


    if (isProfileLoading || !studentProfile) {
        return <ProfileSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/20">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.push('/student/dashboard')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                <Card className="w-full max-w-lg mx-auto animate-slideUpAndFade">
                    <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                            <CardTitle className="text-xl font-semibold">My Profile</CardTitle>
                            <CardDescription>Your personal and academic information.</CardDescription>
                        </div>
                         <Link href="/student/settings" passHref>
                            <Button variant="ghost" size="icon">
                                <Settings className="h-5 w-5" />
                            </Button>
                        </Link>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-6">
                            <div className="space-y-4">
                                <h4 className="font-semibold text-lg">Personal Details</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                    <div><span className="font-medium">Name:</span> {studentProfile.name || mockUser.displayName}</div>
                                    <div><span className="font-medium">Email:</span> {studentProfile.email || mockUser.email}</div>
                                    <div><span className="font-medium">Date of Birth:</span> {studentProfile.dateOfBirth || 'N/A'}</div>
                                    <div><span className="font-medium">Gender:</span> {studentProfile.gender || 'N/A'}</div>
                                    <div className="col-span-2"><span className="font-medium">Address:</span> {studentProfile.address || 'N/A'}</div>
                                </div>
                            </div>
                            <div className="space-y-4">
                                 <h4 className="font-semibold text-lg">Academic Details</h4>
                                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                    <div><span className="font-medium">College:</span> {studentProfile.collegeName || 'N/A'}</div>
                                    <div><span className="font-medium">Student ID:</span> {studentProfile.studentID || 'N/A'}</div>
                                    <div><span className="font-medium">Department:</span> {studentProfile.department || 'N/A'}</div>
                                    <div><span className="font-medium">Admission Year:</span> {studentProfile.admissionYear || 'N/A'}</div>
                                    <div><span className="font-medium">Year:</span> {studentProfile.year || 'N/A'}</div>
                                    <div><span className="font-medium">Semester:</span> {studentProfile.semester || 'N/A'}</div>
                                    <div><span className="font-medium">Section:</span> {studentProfile.section || 'N/A'}</div>
                                 </div>
                            </div>
                        </div>
                    </CardContent>
                     <CardFooter className="flex justify-end">
                        <Button variant="outline" onClick={() => router.push('/')}>Logout</Button>
                    </CardFooter>
                </Card>
            </main>
        </div>
    );
}
