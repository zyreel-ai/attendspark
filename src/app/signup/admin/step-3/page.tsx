'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useUser } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { useAdminOnboarding } from '@/context/AdminOnboardingContext';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Textarea } from '@/components/ui/textarea';

const departments = ["Computer Science (CSE)", "Electronics & Communication (ECE)", "Artificial Intelligence & ML (AI & ML)", "Electrical Engineering (EEE)", "Mechanical Engineering (ME)", "Civil Engineering (CE)", "General Administration"];
const designations = ["Principal", "Head of Department (HOD)", "Admin Officer", "Dean", "Office Staff"];


export default function FinalDetailsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user: authUser } = useUser();
    const { formData, resetFormData } = useAdminOnboarding();
    
    // Personal Details
    const [dateOfBirth, setDateOfBirth] = useState(formData.dateOfBirth || '');
    const [gender, setGender] = useState(formData.gender || '');
    const [address, setAddress] = useState(formData.address || '');

    // Admin Details
    const [collegeName, setCollegeName] = useState(formData.collegeName || '');
    const [adminID, setAdminID] = useState(formData.adminID || '');
    const [department, setDepartment] = useState(formData.department || '');
    const [designation, setDesignation] = useState(formData.designation || '');
    const [officeContact, setOfficeContact] = useState(formData.officeContact || '');
    const [officialEmail, setOfficialEmail] = useState(formData.officialEmail || '');
    
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!formData.uid || !formData.email) {
            toast.error("Account details are missing. Please start over.");
            router.push('/signup/admin');
        }
    }, [formData.uid, formData.email, router]);

    const handleFinish = async () => {
        if (!dateOfBirth || !gender || !address || !collegeName || !adminID || !department || !designation || !officeContact) {
            toast.error("Please fill in all required fields.");
            return;
        }
        if (!firestore || !formData.uid) {
             toast.error("Session expired. Please start the sign-up process again.");
             router.push('/signup/admin');
             return;
        }

        setIsSubmitting(true);
        toast.info("Finalizing your setup...");

        const finalAdminData = {
            ...formData,
            dateOfBirth,
            gender,
            address,
            collegeName,
            adminID,
            department,
            designation,
            officeContact,
            officialEmail,
            role: 'admin',
            createdAt: serverTimestamp()
        };
        
        const finalUserData = {
            id: formData.uid,
            name: formData.fullName,
            email: formData.email,
            role: 'admin'
        };

        try {
            if (!authUser) {
                throw new Error("Authentication session expired. Please log in.");
            }
            
            await updateProfile(authUser, {
                displayName: formData.fullName,
                email: formData.email
            });
            
            // 1. Create the generic user document first for role management.
            const userDocRef = doc(firestore, 'users', formData.uid);
            setDocumentNonBlocking(userDocRef, finalUserData, { merge: true });

            // 2. Create the detailed admin document.
            const adminDocRef = doc(firestore, 'admins', formData.uid);
            setDocumentNonBlocking(adminDocRef, finalAdminData, { merge: false });
            
            toast.success("Setup complete! Welcome to AttendSpark.");
            resetFormData();
            // The useUser hook will automatically handle redirecting to the dashboard

        } catch (error: any) {
            console.error("Error finalizing setup:", error);
            toast.error(error.message || "Failed to save your profile. Please try again.");
            setIsSubmitting(false);
        }
    };

    return (
        <OnboardingStepLayout
            title="Final Details"
            description="Provide your personal and administrative information."
            step={3}
            totalSteps={3}
            onBack={() => router.push('/signup/admin/step-2')}
        >
            <div className="space-y-6">
                 <div className="space-y-4">
                    <h3 className="text-lg font-medium">Personal Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="dob">Date of Birth</Label>
                            <Input id="dob" type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} disabled={isSubmitting}/>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="gender">Gender</Label>
                            <Select onValueChange={(value: 'Male' | 'Female' | 'Other') => setGender(value)} value={gender} disabled={isSubmitting}>
                                <SelectTrigger id="gender"><SelectValue placeholder="Select Gender" /></SelectTrigger>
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
                        <Textarea id="address" value={address} onChange={e => setAddress(e.target.value)} placeholder="Enter your city and state" disabled={isSubmitting}/>
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="text-lg font-medium">Administrative Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="collegeName">College Name</Label>
                            <Input id="collegeName" value={collegeName} onChange={e => setCollegeName(e.target.value)} placeholder="Enter college name" disabled={isSubmitting}/>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="adminID">Admin ID</Label>
                            <Input id="adminID" value={adminID} onChange={e => setAdminID(e.target.value)} placeholder="Enter admin ID" disabled={isSubmitting}/>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div className="space-y-2">
                            <Label htmlFor="department">Department</Label>
                            <Select onValueChange={setDepartment} value={department} disabled={isSubmitting}>
                                <SelectTrigger id="department"><SelectValue placeholder="Select Department" /></SelectTrigger>
                                <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="designation">Designation</Label>
                            <Select onValueChange={setDesignation} value={designation} disabled={isSubmitting}>
                                <SelectTrigger id="designation"><SelectValue placeholder="Select Designation" /></SelectTrigger>
                                <SelectContent>{designations.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                    </div>

                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="officeContact">Office Contact Number</Label>
                            <Input id="officeContact" type="tel" value={officeContact} onChange={e => setOfficeContact(e.target.value)} placeholder="Enter office contact" disabled={isSubmitting}/>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="officialEmail">Official Email (Optional)</Label>
                            <Input id="officialEmail" type="email" value={officialEmail} onChange={e => setOfficialEmail(e.target.value)} placeholder="e.g., admin.office@example.com" disabled={isSubmitting}/>
                        </div>
                    </div>
                </div>
                
                <Button onClick={handleFinish} disabled={isSubmitting} className="w-full">
                    {isSubmitting ? 'Finishing Setup...' : 'Finish Setup'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
