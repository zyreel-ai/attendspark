
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useDoc, useUser, useAuth, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, CheckCircle, XCircle, Shield, Loader2 } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { signOut } from 'firebase/auth';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface StudentProfile {
    collegeName?: string;
    studentId?: string;
    department?: string;
    year?: string;
    semester?: number;
    section?: string;
    admissionYear?: number;
    address?: string;
    dateOfBirth?: string;
    gender?: string;
    name?: string;
    email?: string;
    deviceBound?: boolean;
    rollNo?: string;
}

function ProfileSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 p-4 md:p-8 animate-pulse">
                <Skeleton className="h-9 w-40 mb-4" />
                <Card className="w-full max-w-lg mx-auto">
                    <CardHeader>
                        <CardTitle><Skeleton className="h-8 w-32" /></CardTitle>
                        <CardDescription><Skeleton className="h-4 w-48" /></CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-10 w-full" />
                        </div>
                    </CardContent>
                     <CardFooter className="flex justify-end pt-6">
                        <Skeleton className="h-10 w-24" />
                    </CardFooter>
                </Card>
            </main>
             <BottomNavigation />
        </div>
    )
}

export default function StudentProfilePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const auth = useAuth();
    
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const studentDocRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'users', user.uid);
    }, [firestore, user]);
    const { data: studentProfile, isLoading: isProfileLoading } = useDoc<StudentProfile>(studentDocRef);
    
    useEffect(() => {
        if (studentProfile?.name) {
            setName(studentProfile.name);
        } else if (user?.displayName) {
            setName(user.displayName);
        }
    }, [studentProfile?.name, user?.displayName]);

    const handleSave = async () => {
        if (!user || !firestore) return;
        setIsSaving(true);
        try {
            const userDocRef = doc(firestore, 'users', user.uid);
            await updateDocumentNonBlocking(userDocRef, { name });
            
            const publicProfileRef = doc(firestore, 'public_profiles', user.uid);
            await updateDocumentNonBlocking(publicProfileRef, { name });

            toast.success("Profile updated successfully!");
        } catch(error) {
            console.error("Error updating profile:", error);
            toast.error("Failed to update profile.");
        } finally {
            setIsSaving(false);
            setIsEditing(false);
        }
    };
    
    const handleLogout = () => {
        if (!auth) return;
        signOut(auth).then(() => {
            router.push('/login');
        });
    }

    if (isUserLoading || isProfileLoading || !studentProfile) {
        return <ProfileSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-20 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.push('/student/dashboard')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                <Card className="w-full max-w-lg mx-auto animate-slideUpAndFade">
                    <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                            <CardTitle>My Account</CardTitle>
                            <CardDescription>Your personal, academic, and device security information.</CardDescription>
                        </div>
                        {!isEditing && (
                            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>Edit Name</Button>
                        )}
                    </CardHeader>
                    
                    <CardContent>
                        {isEditing ? (
                             <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="displayName">Display Name</Label>
                                    <Input
                                        id="displayName"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        disabled={isSaving}
                                    />
                                </div>
                                <p className="text-sm text-muted-foreground pt-4">Only your display name can be edited. For other changes, please contact administration.</p>
                            </div>
                        ) : (
                            <div className="space-y-8">
                                <div className="space-y-4">
                                    <h3 className="font-semibold text-lg">Device Security</h3>
                                    <Link href="/student/settings" className="block">
                                        <div className={cn(
                                            "flex items-center justify-between gap-3 p-3 rounded-lg text-center transition-colors",
                                            studentProfile.deviceBound 
                                                ? 'bg-green-100 text-green-800 hover:bg-green-200/70' 
                                                : 'bg-red-100 text-red-800 hover:bg-red-200/70'
                                        )}>
                                            <div className="flex items-center gap-2">
                                                {studentProfile.deviceBound ? <CheckCircle className="h-5 w-5"/> : <XCircle className="h-5 w-5" />}
                                                <h4 className="font-semibold">{studentProfile.deviceBound ? 'Device Ready & Bound' : 'Device Not Bound'}</h4>
                                            </div>
                                            <Button size="sm" variant="outline" className="bg-white/50 text-foreground">
                                                <Shield className="mr-2 h-4 w-4"/> View Status
                                            </Button>
                                        </div>
                                    </Link>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="font-semibold text-lg">Personal Details</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                        <div><span className="font-medium">Name:</span> {studentProfile.name || user?.displayName}</div>
                                        <div><span className="font-medium">Email:</span> {studentProfile.email || user?.email}</div>
                                        <div><span className="font-medium">Date of Birth:</span> {studentProfile.dateOfBirth || 'N/A'}</div>
                                        <div><span className="font-medium">Gender:</span> {studentProfile.gender || 'N/A'}</div>
                                        <div className="col-span-2"><span className="font-medium">Address:</span> {studentProfile.address || 'N/A'}</div>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                     <h3 className="font-semibold text-lg">Academic Details</h3>
                                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                        <div><span className="font-medium">College:</span> {studentProfile.collegeName || 'N/A'}</div>
                                        <div><span className="font-medium">Student ID:</span> {studentProfile.rollNo || user.uid}</div>
                                        <div><span className="font-medium">Department:</span> {studentProfile.department || 'N/A'}</div>
                                        <div><span className="font-medium">Admission Year:</span> {studentProfile.admissionYear || 'N/A'}</div>
                                        <div><span className="font-medium">Year:</span> {studentProfile.year || 'N/A'}</div>
                                        <div><span className="font-medium">Semester:</span> {studentProfile.semester || 'N/A'}</div>
                                        <div><span className="font-medium">Section:</span> {studentProfile.section || 'N/A'}</div>
                                     </div>
                                </div>
                            </div>
                        )}
                    </CardContent>
                     <CardFooter className="flex justify-end gap-2">
                        {isEditing ? (
                            <>
                                <Button variant="ghost" onClick={() => setIsEditing(false)} disabled={isSaving}>Cancel</Button>
                                <Button onClick={handleSave} disabled={isSaving || !name}>
                                    {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Saving...</> : 'Save Changes'}
                                </Button>
                            </>
                        ) : (
                            <Button variant="outline" onClick={handleLogout}>Logout</Button>
                        )}
                    </CardFooter>
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}
