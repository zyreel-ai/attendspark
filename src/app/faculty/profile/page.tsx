
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, updateDocumentNonBlocking, useDoc, useUser, useAuth, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import BottomNavigation from '@/components/BottomNavigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { signOut } from 'firebase/auth';

interface FacultyProfile {
    collegeName?: string;
    facultyId?: string;
    department?: string;
    designation?: string;
    qualification?: string;
    experienceYears?: number;
    subjectsHandled?: string[];
    address?: string;
    dateOfBirth?: string;
    gender?: string;
    name?: string;
}

function ProfileSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 p-4 md:p-8 pb-20 animate-pulse">
                 <Skeleton className="h-9 w-40 mb-4" />
                <Card className="w-full max-w-lg mx-auto">
                     <CardHeader>
                        <CardTitle><Skeleton className="h-8 w-32" /></CardTitle>
                         <CardDescription><Skeleton className="h-4 w-48" /></CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-6">
                        <div className="space-y-4">
                             <h4 className="font-semibold text-lg"><Skeleton className="h-6 w-24" /></h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                 <Skeleton className="h-10 w-full" />
                                 <Skeleton className="h-10 w-full" />
                            </div>
                        </div>
                         <div className="space-y-4">
                             <h4 className="font-semibold text-lg"><Skeleton className="h-6 w-24" /></h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                 <Skeleton className="h-10 w-full" />
                                 <Skeleton className="h-10 w-full" />
                            </div>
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

export default function FacultyProfilePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();
    const { user, isUserLoading } = useUser();
    
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const facultyDocRef = useMemoFirebase(() => {
        if (!user || !firestore) return null;
        return doc(firestore, 'users', user.uid);
    }, [user, firestore]);

    const { data: facultyProfile, isLoading: isProfileLoading } = useDoc<FacultyProfile>(facultyDocRef);

    useEffect(() => {
        if (user?.displayName) {
            setName(user.displayName);
        }
        if (facultyProfile?.name) {
            setName(facultyProfile.name);
        }
    }, [facultyProfile?.name, user?.displayName]);
    
    const handleSave = async () => {
        if (!user || !firestore) return;
        setIsSaving(true);
        try {
            const userDocRef = doc(firestore, 'users', user.uid);
            const publicProfileRef = doc(firestore, 'public_profiles', user.uid);
            
            await updateDocumentNonBlocking(userDocRef, { name });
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
        if(!auth) return;
        signOut(auth).then(() => {
            router.push('/login');
        });
    }

    if (isUserLoading || isProfileLoading || !facultyProfile) {
        return <ProfileSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.push('/faculty/dashboard')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                 <Card className="w-full max-w-lg mx-auto animate-slideUpAndFade">
                    <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                            <CardTitle>My Profile</CardTitle>
                            <CardDescription>Your personal and professional information.</CardDescription>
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
                             <div className="space-y-6">
                                <div className="space-y-4">
                                    <h3 className="font-semibold text-lg">Personal Details</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                        <div><span className="font-medium">Name:</span> {facultyProfile.name || user.displayName}</div>
                                        <div><span className="font-medium">Email:</span> {user?.email || 'N/A'}</div>
                                        <div><span className="font-medium">Date of Birth:</span> {facultyProfile.dateOfBirth || 'N/A'}</div>
                                        <div><span className="font-medium">Gender:</span> {facultyProfile.gender || 'N/A'}</div>
                                        <div className="col-span-2"><span className="font-medium">Address:</span> {facultyProfile.address || 'N/A'}</div>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                     <h3 className="font-semibold text-lg">Professional Details</h3>
                                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                        <div><span className="font-medium">College:</span> {facultyProfile.collegeName || 'N/A'}</div>
                                        <div><span className="font-medium">Faculty ID:</span> {facultyProfile.facultyId || 'N/A'}</div>
                                        <div><span className="font-medium">Department:</span> {facultyProfile.department || 'N/A'}</div>
                                        <div><span className="font-medium">Designation:</span> {facultyProfile.designation || 'N/A'}</div>
                                        <div><span className="font-medium">Qualification:</span> {facultyProfile.qualification || 'N/A'}</div>
                                        <div><span className="font-medium">Experience:</span> {facultyProfile.experienceYears ? `${facultyProfile.experienceYears} years` : 'N/A'}</div>
                                     </div>
                                     <div className="col-span-2 space-y-2 pt-2">
                                        <div className="font-medium text-sm">Subjects Handled:</div>
                                        <div className="flex flex-wrap gap-2">
                                            {facultyProfile.subjectsHandled && facultyProfile.subjectsHandled.length > 0 ? 
                                                facultyProfile.subjectsHandled.map(subject => <Badge key={subject} variant="secondary">{subject}</Badge>) :
                                                <span className="text-sm text-muted-foreground">No subjects listed.</span>
                                            }
                                        </div>
                                     </div>
                                </div>
                            </div>
                        )}
                    </CardContent>
                    <CardFooter className="flex justify-end gap-2">
                        {isEditing ? (
                             <>
                                <Button variant="ghost" onClick={() => {
                                    setIsEditing(false); 
                                    setName(facultyProfile?.name || user?.displayName || ''); // Reset name on cancel
                                }} disabled={isSaving}>Cancel</Button>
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
