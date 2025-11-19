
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

export default function OnboardingDetailsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user } = useUser();

    const [department, setDepartment] = useState('');
    const [year, setYear] = useState('');
    const [section, setSection] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const canContinue = department && year && section;

    const handleSaveDetails = async () => {
        if (!canContinue || !firestore || !user) {
            toast.error("Please fill out all fields.");
            return;
        }

        setIsSaving(true);
        toast.info("Saving your details...");

        const userDocRef = doc(firestore, 'users', user.uid);
        const profileData = {
            department,
            year,
            section,
        };

        try {
            await updateDocumentNonBlocking(userDocRef, profileData);
            toast.success("Profile updated successfully!");
            // The AuthGuard will now detect the completed profile and redirect to the dashboard.
            router.push('/'); 
        } catch (e) {
            console.error("Error updating profile:", e);
            toast.error("Could not save details. Please try again.");
            setIsSaving(false);
        }
    };

    return (
        <OnboardingStepLayout
            title="Tell Us About Yourself"
            description="These details help us place you in the correct classes. This can be changed later."
            step={2}
            totalSteps={2}
        >
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="department">Department</Label>
                    <Input id="department" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="e.g., Computer Science" disabled={isSaving} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="year">Year</Label>
                        <Input id="year" value={year} onChange={(e) => setYear(e.target.value)} placeholder="e.g., 3rd" disabled={isSaving} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="section">Section</Label>
                        <Input id="section" value={section} onChange={(e) => setSection(e.target.value)} placeholder="e.g., A" disabled={isSaving} />
                    </div>
                </div>
            </div>

            <div className="mt-8">
                 <Button 
                    className="w-full" 
                    onClick={handleSaveDetails}
                    disabled={!canContinue || isSaving}
                 >
                    {isSaving ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                        </>
                    ) : 'Complete Setup'}
                 </Button>
            </div>
        </OnboardingStepLayout>
    );
}
