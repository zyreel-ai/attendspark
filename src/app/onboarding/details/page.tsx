
'use client';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Suspense } from 'react';

function OnboardingDetails() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const [name, setName] = useState('');
    const [roleId, setRoleId] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const role = searchParams.get('role') as 'student' | 'faculty' | 'admin' | null;

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.replace('/login');
        }
        if (!role) {
            router.replace('/onboarding/role');
        }
    }, [user, isUserLoading, router, role]);

    const getRoleIdLabel = () => {
        switch (role) {
            case 'student': return 'Student ID';
            case 'faculty': return 'Faculty ID';
            case 'admin': return 'Admin ID';
            default: return 'Unique ID';
        }
    }

    const handleContinue = async () => {
        if (!name || !roleId) {
            toast.error('Please fill in all fields.');
            return;
        }
        if (!user || !firestore || !role) return;

        setIsSaving(true);
        toast.info('Saving your profile...');

        const userDocRef = doc(firestore, 'users', user.uid);
        
        const profileData: any = {
            id: user.uid,
            name: name,
            email: user.email,
            role: role,
        };

        if (role === 'student') profileData.studentId = roleId;
        if (role === 'faculty') profileData.facultyId = roleId;
        if (role === 'admin') profileData.adminId = roleId;

        try {
            await setDocumentNonBlocking(userDocRef, profileData, { merge: true });
            toast.success('Profile saved!');
            router.push(`/${role}/dashboard`);
        } catch (error: any) {
            console.error('Error saving profile:', error);
            toast.error('Failed to save profile', { description: error.message });
            setIsSaving(false);
        }
    };
    
    if (isUserLoading || !user || !role) {
        return <OnboardingStepLayout title="Loading..." description="" step={2} totalSteps={2} />;
    }

    return (
        <OnboardingStepLayout
            title="Tell us about yourself"
            description="This information will be used to set up your profile."
            step={2}
            totalSteps={2}
            onBack={() => router.push('/onboarding/role')}
        >
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="John Doe"
                        disabled={isSaving}
                    />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="roleId">{getRoleIdLabel()}</Label>
                    <Input
                        id="roleId"
                        value={roleId}
                        onChange={(e) => setRoleId(e.target.value)}
                        placeholder="Enter your ID number"
                        disabled={isSaving}
                    />
                </div>
            </div>

            <div className="mt-8">
                 <Button className="w-full" onClick={handleContinue} disabled={isSaving}>
                    {isSaving ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Finishing up...
                        </>
                    ) : 'Complete Setup'}
                 </Button>
            </div>
        </OnboardingStepLayout>
    );
}


export default function OnboardingDetailsPage() {
    return (
        <Suspense>
            <OnboardingDetails />
        </Suspense>
    )
}
