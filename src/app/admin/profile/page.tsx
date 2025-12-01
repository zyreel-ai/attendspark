
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore, useDoc, useUser, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { signOut } from 'firebase/auth';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface AdminProfile {
    name?: string;
    email?: string;
    designation?: string;
    department?: string;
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
            <main className="flex-1 p-4 md:p-8 animate-pulse">
                <h1 className="text-2xl font-semibold mb-4"><Skeleton className="h-8 w-32" /></h1>
                <Card className="w-full max-w-2xl mx-auto">
                    <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                             <CardTitle><Skeleton className="h-8 w-48" /></CardTitle>
                             <CardDescription><Skeleton className="h-5 w-64 mt-2" /></CardDescription>
                        </div>
                        <Skeleton className="h-10 w-24" />
                    </CardHeader>
                    <CardContent className="space-y-8 pt-6">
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
        </div>
    )
}


export default function AdminProfilePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();
    const { user, isUserLoading } = useUser();

    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    
    const adminDocRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'users', user.uid);
    }, [firestore, user]);

    const { data: adminProfile, isLoading: isProfileLoading } = useDoc<AdminProfile>(adminDocRef);

    useEffect(() => {
        if (adminProfile?.name) {
            setName(adminProfile.name);
        } else if (user?.displayName) {
            setName(user.displayName);
        }
    }, [adminProfile?.name, user?.displayName]);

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

    if (isUserLoading || isProfileLoading || !adminProfile) {
        return <ProfileSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <h1 className="text-2xl font-semibold mb-4">My Profile</h1>
                 <Card className="w-full max-w-2xl mx-auto animate-slideUpAndFade">
                    <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                            <CardTitle>Admin Profile</CardTitle>
                            <CardDescription>Your personal and administrative information.</CardDescription>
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
                                <p className="text-sm text-muted-foreground pt-4">Only your display name can be edited. For other changes, please contact support.</p>
                            </div>
                        ) : (
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                                <DetailRow label="Name" value={adminProfile.name || user?.displayName} />
                                <DetailRow label="Email" value={adminProfile.email || user?.email} />
                                <DetailRow label="Department" value={adminProfile.department} />
                                <DetailRow label="Designation" value={adminProfile.designation} />
                            </div>
                        )}
                    </CardContent>
                     <CardFooter className="flex justify-end gap-2 pt-6">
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
        </div>
    );
}
