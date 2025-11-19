
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useFirestore, updateDocumentNonBlocking, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function OnboardingPersonalDetailsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user } = useUser();

    const [fullName, setFullName] = useState(user?.displayName || '');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [gender, setGender] = useState('');
    const [address, setAddress] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const canContinue = fullName && dateOfBirth && gender && address;

    const handleSaveDetails = async () => {
        if (!canContinue || !firestore || !user) {
            toast.error("Please fill out all fields.");
            return;
        }
        setIsSaving(true);
        const userDocRef = doc(firestore, 'users', user.uid);
        const profileData = {
            name: fullName,
            dateOfBirth,
            gender,
            address,
        };
        try {
            await updateDocumentNonBlocking(userDocRef, profileData);
            router.push('/onboarding/role-details'); 
        } catch (e) {
            console.error("Error updating profile:", e);
            toast.error("Could not save details. Please try again.");
            setIsSaving(false);
        }
    };

    return (
        <OnboardingStepLayout
            title="Personal Details"
            description="Let's get some basic information. This will be visible on your profile."
            step={2}
            totalSteps={4}
        >
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g., John Doe" disabled={isSaving} />
                </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="dob">Date of Birth</Label>
                        <Input id="dob" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} disabled={isSaving} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="gender">Gender</Label>
                        <Select onValueChange={setGender} value={gender} disabled={isSaving}>
                            <SelectTrigger id="gender"><SelectValue placeholder="Select..." /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Male">Male</SelectItem>
                                <SelectItem value="Female">Female</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="e.g., 123 Main St, Anytown" disabled={isSaving} />
                </div>
            </div>
            <div className="mt-8">
                 <Button className="w-full" onClick={handleSaveDetails} disabled={!canContinue || isSaving}>
                    {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : 'Continue'}
                 </Button>
            </div>
        </OnboardingStepLayout>
    );
}
