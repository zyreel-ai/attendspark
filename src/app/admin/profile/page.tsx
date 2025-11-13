'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import Header from '@/components/Header';
import BottomNavigation from '@/components/BottomNavigation';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function AdminProfilePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    
    const [isEditing, setIsEditing] = useState(false);
    const [displayName, setDisplayName] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/');
        } else if (user && user.role !== 'admin') {
            router.push(`/${user.role}/dashboard`);
        }
        if (user) {
            setDisplayName(user.displayName || '');
        }
    }, [user, isUserLoading, router]);
    
    const handleSave = () => {
        if (!user || !firestore) return;
        setIsSaving(true);
        const userDocRef = doc(firestore, 'users', user.uid);
        updateDocumentNonBlocking(userDocRef, { name: displayName });
        // In a real app you might want to update the auth profile too
        // updateProfile(user, { displayName: displayName });
        setIsSaving(false);
        setIsEditing(false);
    };


    if (isUserLoading || !user) {
        return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Card>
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
                             <div className="space-y-2">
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
