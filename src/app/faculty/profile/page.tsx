'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, updateDocumentNonBlocking, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { useAuth } from '@/firebase';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

interface FacultyProfile {
    collegeName?: string;
    facultyID?: string;
    department?: string;
    designation?: string;
    qualification?: string;
    experienceYears?: number;
    subjectsHandled?: string[];
    address?: string;
    dateOfBirth?: string;
    gender?: string;
}

function ProfileSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 p-4 md:p-8">
                <Card className="w-full max-w-lg mx-auto shadow-md">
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
            <BottomNavigation />
        </div>
    )
}

export default function FacultyProfilePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();
    const { user, isUserLoading, refreshUser } = useUser();
    
    const [isEditing, setIsEditing] = useState(false);
    const [displayName, setDisplayName] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const facultyDocRef = useMemo(() => {
        if (!user || !firestore) return null;
        return doc(firestore, 'faculty', user.uid);
    }, [user, firestore]);

    const { data: facultyProfile, isLoading: isProfileLoading } = useDoc<FacultyProfile>(facultyDocRef);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/login');
        } else if (user && user.role !== 'faculty') {
            if (user.role) router.push(`/${user.role}/dashboard`);
        }
        if (user) {
            setDisplayName(user.displayName || '');
        }
    }, [user, isUserLoading, router]);

    const handleLogout = async () => {
        if (auth) {
            await auth.signOut();
            router.push('/login');
        }
    };

     const handleSave = async () => {
        if (!user || !firestore || !auth.currentUser) return;
        setIsSaving(true);
        try {
            const userDocRef = doc(firestore, 'users', user.uid);
            const facultyProfileDocRef = doc(firestore, 'faculty', user.uid);

            updateDocumentNonBlocking(userDocRef, { name: displayName });
            updateDocumentNonBlocking(facultyProfileDocRef, { fullName: displayName });

            await updateProfile(auth.currentUser, { displayName: displayName });
            
            await refreshUser();

            toast.success("Profile updated successfully!");
        } catch(error) {
            console.error("Error updating profile:", error);
            toast.error("Failed to update profile.");
        } finally {
            setIsSaving(false);
            setIsEditing(false);
        }
    };

    if (isUserLoading || !user || !user.role || isProfileLoading || !facultyProfile) {
        return <ProfileSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Card className="w-full max-w-lg mx-auto shadow-md">
                    <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                            <CardTitle>My Profile</CardTitle>
                            <CardDescription>Your personal and professional information.</CardDescription>
                        </div>
                        {!isEditing && (
                            <Button variant="outline" onClick={() => setIsEditing(true)}>Edit Name</Button>
                        )}
                    </CardHeader>
                    <CardContent>
                       {isEditing ? (
                             <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="displayName">Name</Label>
                                    <Input
                                        id="displayName"
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                        disabled={isSaving}
                                    />
                                </div>
                                <p className="text-sm text-muted-foreground pt-4">Only your name can be edited. For other changes, please contact administration.</p>
                            </div>
                        ) : (
                             <div className="space-y-6">
                                <div className="space-y-4">
                                    <h4 className="font-semibold text-lg">Personal Details</h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                        <div><span className="font-medium">Name:</span> {user.displayName || 'N/A'}</div>
                                        <div><span className="font-medium">Email:</span> {user.email || 'N/A'}</div>
                                        <div><span className="font-medium">Date of Birth:</span> {facultyProfile.dateOfBirth || 'N/A'}</div>
                                        <div><span className="font-medium">Gender:</span> {facultyProfile.gender || 'N/A'}</div>
                                        <div className="col-span-2"><span className="font-medium">Address:</span> {facultyProfile.address || 'N/A'}</div>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                     <h4 className="font-semibold text-lg">Professional Details</h4>
                                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                        <div><span className="font-medium">College:</span> {facultyProfile.collegeName || 'N/A'}</div>
                                        <div><span className="font-medium">Faculty ID:</span> {facultyProfile.facultyID || 'N/A'}</div>
                                        <div><span className="font-medium">Department:</span> {facultyProfile.department || 'N/A'}</div>
                                        <div><span className="font-medium">Designation:</span> {facultyProfile.designation || 'N/A'}</div>
                                        <div><span className="font-medium">Qualification:</span> {facultyProfile.qualification || 'N/A'}</div>
                                        <div><span className="font-medium">Experience:</span> {facultyProfile.experienceYears} years</div>
                                     </div>
                                     <div className="col-span-2 space-y-2">
                                        <div className="font-medium">Subjects Handled:</div>
                                        <div className="flex flex-wrap gap-2">
                                            {facultyProfile.subjectsHandled?.map(subject => <Badge key={subject} variant="secondary">{subject}</Badge>)}
                                        </div>
                                     </div>
                                </div>
                            </div>
                        )}
                    </CardContent>
                    {isEditing ? (
                        <CardFooter className="flex justify-end gap-2">
                            <Button variant="ghost" onClick={() => setIsEditing(false)} disabled={isSaving}>Cancel</Button>
                            <Button onClick={handleSave} disabled={isSaving}>
                                {isSaving ? 'Saving...' : 'Save'}
                            </Button>
                        </CardFooter>
                    ) : (
                         <CardFooter className="flex justify-end">
                            <Button variant="destructive" onClick={handleLogout}>Logout</Button>
                        </CardFooter>
                    )}
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}
