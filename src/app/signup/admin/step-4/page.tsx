'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useAdminOnboarding } from '@/context/AdminOnboardingContext';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useUser, initiateEmailSignUp } from '@/firebase';

const departments = ["Computer Science (CSE)", "Electronics & Communication (ECE)", "Artificial Intelligence & ML (AI & ML)", "Electrical Engineering (EEE)", "Mechanical Engineering (ME)", "Civil Engineering (CE)"];
const designations = ["Principal", "Head of Department (HOD)", "Admin Officer", "Dean"];

export default function OrganizationalDetailsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user: authUser } = useUser();
    const { formData, updateFormData, resetFormData } = useAdminOnboarding();
    
    const [collegeName, setCollegeName] = useState(formData.collegeName || '');
    const [adminID, setAdminID] = useState(formData.adminID || '');
    const [department, setDepartment] = useState(formData.department || '');
    const [designation, setDesignation] = useState(formData.designation || '');
    const [officeContact, setOfficeContact] = useState(formData.officeContact || '');
    const [officialEmail, setOfficialEmail] = useState(formData.officialEmail || '');
    
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!formData.uid) {
            toast.error("Account details are missing. Please start over.");
            router.push('/signup/admin');
        }
    }, [formData.uid, router]);

    const handleFinish = async () => {
        if (!collegeName || !adminID || !department || !designation || !officeContact) {
            toast.error("Please fill in all required fields.");
            return;
        }
        if (!firestore || !formData.uid || !formData.email || !formData.name || !formData.password) {
             toast.error("Session expired. Please start the sign-up process again.");
             router.push('/signup/admin');
             return;
        }

        setIsSubmitting(true);
        toast.info("Finalizing your setup...");

        const finalData = {
            ...formData,
            collegeName,
            adminID,
            department,
            designation,
            officeContact,
            officialEmail,
            createdAt: serverTimestamp()
        };
        delete finalData.password;
        
        try {
            if (!authUser?.auth) {
                throw new Error("Authentication service is not available.");
            }
            initiateEmailSignUp(authUser.auth, formData.email, formData.password, {
                name: formData.name,
                role: 'admin',
                firestore,
                onSuccess: (newUser) => {
                    const adminDocRef = doc(firestore, 'admins', newUser.uid);
                    finalData.uid = newUser.uid;
                    setDocumentNonBlocking(adminDocRef, finalData);
                    
                    toast.success("Setup complete! Welcome to AttendSpark.");
                    resetFormData();
                },
                onError: (error) => {
                    throw error; 
                }
            });

        } catch (error: any) {
            console.error("Error finalizing setup:", error);
            toast.error(error.message || "Failed to save your profile. Please try again.");
            setIsSubmitting(false);
        }
    };

    return (
        <OnboardingStepLayout
            title="Administrative Information"
            description="Connect your profile to your institution."
            step={4}
            totalSteps={4}
        >
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="collegeName">College Name</Label>
                        <Input id="collegeName" value={collegeName} onChange={e => setCollegeName(e.target.value)} placeholder="JNTU Hyderabad" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="adminID">Admin ID</Label>
                        <Input id="adminID" value={adminID} onChange={e => setAdminID(e.target.value)} placeholder="ADM-001" />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <Label htmlFor="department">Department</Label>
                        <Select onValueChange={setDepartment} value={department}>
                            <SelectTrigger id="department"><SelectValue placeholder="Select Department" /></SelectTrigger>
                            <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="designation">Designation</Label>
                        <Select onValueChange={setDesignation} value={designation}>
                            <SelectTrigger id="designation"><SelectValue placeholder="Select Designation" /></SelectTrigger>
                            <SelectContent>{designations.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="officeContact">Office Contact Number</Label>
                        <Input id="officeContact" type="tel" value={officeContact} onChange={e => setOfficeContact(e.target.value)} placeholder="040-12345678" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="officialEmail">Official Email (Optional)</Label>
                        <Input id="officialEmail" type="email" value={officialEmail} onChange={e => setOfficialEmail(e.target.value)} placeholder="admin.office@jntuh.ac.in" />
                    </div>
                </div>
                
                <Button onClick={handleFinish} disabled={isSubmitting} className="w-full">
                    {isSubmitting ? 'Finishing Setup...' : 'Finish Setup'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
