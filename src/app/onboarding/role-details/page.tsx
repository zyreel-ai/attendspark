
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

function StudentFields({ data, setData, isSaving }: any) {
    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input id="department" value={data.department || ''} onChange={(e) => setData({ ...data, department: e.target.value })} placeholder="e.g., Computer Science" disabled={isSaving} />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="year">Year</Label>
                    <Input id="year" value={data.year || ''} onChange={(e) => setData({ ...data, year: e.target.value })} placeholder="e.g., 3rd" disabled={isSaving} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="section">Section</Label>
                    <Input id="section" value={data.section || ''} onChange={(e) => setData({ ...data, section: e.target.value })} placeholder="e.g., A" disabled={isSaving} />
                </div>
            </div>
        </div>
    );
}

function FacultyFields({ data, setData, isSaving }: any) {
     return (
        <div className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input id="department" value={data.department || ''} onChange={(e) => setData({ ...data, department: e.target.value })} placeholder="e.g., Computer Science" disabled={isSaving} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="designation">Designation</Label>
                <Input id="designation" value={data.designation || ''} onChange={(e) => setData({ ...data, designation: e.target.value })} placeholder="e.g., Assistant Professor" disabled={isSaving} />
            </div>
        </div>
    );
}

function AdminFields({ data, setData, isSaving }: any) {
    return (
        <div className="space-y-4">
             <div className="space-y-2">
                <Label htmlFor="department">Department / Office</Label>
                <Input id="department" value={data.department || ''} onChange={(e) => setData({ ...data, department: e.target.value })} placeholder="e.g., IT Administration" disabled={isSaving} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="designation">Designation</Label>
                <Input id="designation" value={data.designation || ''} onChange={(e) => setData({ ...data, designation: e.target.value })} placeholder="e.g., System Administrator" disabled={isSaving} />
            </div>
        </div>
    );
}


export default function OnboardingRoleDetailsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

    const [roleDetails, setRoleDetails] = useState({});
    const [isSaving, setIsSaving] = useState(false);
    const [userRole, setUserRole] = useState<'student' | 'faculty' | 'admin' | null>(null);

    // This is a bit of a hack to get the role. In a real app, this would be in the user's custom claims.
    // We read it from the path of the original signup. For now, we'll assume it's on the user doc.
    useState(() => {
        if(user && firestore) {
            doc(firestore, 'users', user.uid).get().then(docSnap => {
                if(docSnap.exists()) {
                    setUserRole(docSnap.data().role);
                }
            })
        }
    });

    const renderFieldsForRole = () => {
        switch (userRole) {
            case 'student':
                return <StudentFields data={roleDetails} setData={setRoleDetails} isSaving={isSaving} />;
            case 'faculty':
                return <FacultyFields data={roleDetails} setData={setRoleDetails} isSaving={isSaving} />;
            case 'admin':
                return <AdminFields data={roleDetails} setData={setRoleDetails} isSaving={isSaving} />;
            default:
                return <p>Loading role details...</p>;
        }
    };
    
    const canContinue = userRole === 'student' ?
        !!(roleDetails as any).department && !!(roleDetails as any).year && !!(roleDetails as any).section :
        !!(roleDetails as any).department && !!(roleDetails as any).designation;


    const handleSaveDetails = async () => {
        if (!canContinue || !firestore || !user) {
            toast.error("Please fill out all required fields.");
            return;
        }
        setIsSaving(true);
        const userDocRef = doc(firestore, 'users', user.uid);
        try {
            await updateDocumentNonBlocking(userDocRef, roleDetails);
            router.push('/onboarding/security'); 
        } catch (e) {
            console.error("Error updating profile:", e);
            toast.error("Could not save details. Please try again.");
            setIsSaving(false);
        }
    };

    return (
        <OnboardingStepLayout
            title="Role-Specific Details"
            description="Please provide the following information relevant to your role at the institution."
            step={3}
            totalSteps={4}
        >
            {renderFieldsForRole()}

            <div className="mt-8">
                 <Button 
                    className="w-full" 
                    onClick={handleSaveDetails}
                    disabled={!canContinue || isSaving || !userRole}
                 >
                    {isSaving ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                        </>
                    ) : 'Continue'}
                 </Button>
            </div>
        </OnboardingStepLayout>
    );
}

