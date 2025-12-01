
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
    name?: string;
    email?: string;
    department?: string;
    designation?: string;
    courses?: string[];
}

const DetailRow = ({ label, value }: { label: string; value?: string | null }) => {
    if (!value) return null;
    return (
        <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <p className="text-base">{value}</p>
        </div>
    );
};


function ProfileSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 p-4 md:p-8 pb-20 animate-pulse">
                 <Skeleton className="h-9 w-40 mb-4" />
                <Card className="w-full max-w-lg mx-auto">
                     <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                            <CardTitle><Skeleton className="h-8 w-32" /></CardTitle>
                            <CardDescription><Skeleton className="h-4 w-48 mt-2" /></CardDescription>
                        </div>
                        <Skeleton className="h-9 w-24" />
                    </CardHeader>
                    <CardContent className="space-y-6 pt-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                             <Skeleton className="h-12 w-full" />
                             <Skeleton className="h-12 w-full" />
                             <Skeleton className="h-12 w-full" />
                             <Skeleton className="h-12 w-full" />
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
        if (facultyProfile?.name) {
            setName(facultyProfile.name);
        } else if (user?.displayName) {
            setName(user.displayName);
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
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                                    <DetailRow label="Name" value={facultyProfile.name || user.displayName} />
                                    <DetailRow label="Email" value={user?.email} />
                                    <DetailRow label="Department" value={facultyProfile.department} />
                                    <DetailRow label="Designation" value={facultyProfile.designation} />
                                </div>
                                 <div className="space-y-2">
                                    <p className="text-sm font-medium text-muted-foreground">Courses Handled</p>
                                    <div className="flex flex-wrap gap-2">
                                        {facultyProfile.courses && facultyProfile.courses.length > 0 ? 
                                            facultyProfile.courses.map(course => <Badge key={course} variant="secondary">{course}</Badge>) :
                                            <span className="text-sm text-muted-foreground">No courses listed.</span>
                                        }
                                    </div>
                                 </div>
                            </div>
                        )}
                    </CardContent>
                    <CardFooter className="flex justify-end gap-2 pt-6">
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
