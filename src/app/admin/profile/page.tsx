'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { useAuth } from '@/firebase';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';

function ProfileSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 p-4 md:p-8">
                <Card className="w-full max-w-md mx-auto">
                    <CardHeader>
                        <Skeleton className="h-8 w-32" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-16" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-16" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                         <div className="space-y-2">
                            <Skeleton className="h-4 w-16" />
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


export default function AdminProfilePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();
    const { user, isUserLoading, refreshUser } = useUser();
    
    const [isEditing, setIsEditing] = useState(false);
    const [displayName, setDisplayName] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/login');
        } else if (user && user.role !== 'admin') {
            if(user.role) router.push(`/${user.role}/dashboard`);
        }
        if (user) {
            setDisplayName(user.displayName || '');
        }
    }, [user, isUserLoading, router]);
    
    const handleSave = async () => {
        if (!user || !firestore || !auth.currentUser) return;
        setIsSaving(true);
        try {
            const userDocRef = doc(firestore, 'users', user.uid);
            
            // This will only update the name in the Firestore document
            updateDocumentNonBlocking(userDocRef, { name: displayName });
            
            // This updates the displayName in the Firebase Auth user record
            await updateProfile(auth.currentUser, { displayName: displayName });
            
            // This forces the useUser hook to re-fetch the user data,
            // including the freshly updated name from both auth and firestore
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


    if (isUserLoading || !user) {
        return <ProfileSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Card className="w-full max-w-md mx-auto bg-card/60 backdrop-blur-xl">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>My Profile</CardTitle>
                         {!isEditing && (
                            <Button variant="outline" onClick={() => setIsEditing(true)}>Edit</Button>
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
                                 <div className="space-y-2">
                                    <Label>Email</Label>
                                    <Input value={user.email || 'N/A'} disabled />
                                </div>
                                <div className="space-y-2">
                                    <Label>Role</Label>
                                    <Input value={user.role} disabled />
                                </div>
                            </div>
                        ) : (
                             <div className="space-y-4">
                                <p><strong>Name:</strong> {user.displayName || 'N/A'}</p>
                                <p><strong>Email:</strong> {user.email || 'N/A'}</p>
                                <p><strong>Role:</strong> {user.role}</p>
                            </div>
                        )}
                    </CardContent>
                    {isEditing && (
                        <CardFooter className="flex justify-end gap-2">
                            <Button variant="ghost" onClick={() => setIsEditing(false)} disabled={isSaving}>Cancel</Button>
                            <Button onClick={handleSave} disabled={isSaving}>
                                {isSaving ? 'Saving...' : 'Save'}
                            </Button>
                        </CardFooter>
                    )}
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}
