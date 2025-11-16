'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useUser } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { useFacultyOnboarding } from '@/context/FacultyOnboardingContext';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';

const departments = ["Computer Science (CSE)", "Electronics & Communication (ECE)", "Artificial Intelligence & ML (AI & ML)", "Electrical Engineering (EEE)", "Mechanical Engineering (ME)", "Civil Engineering (CE)"];
const designations = ["Assistant Professor", "Associate Professor", "Professor", "Head of Department (HOD)", "Lecturer"];
const qualifications = ["B.Tech", "M.Tech", "PhD", "Other"];
const allSubjects = ["Machine Learning", "Deep Learning", "Data Structures", "Algorithms", "Database Management", "Operating Systems", "Computer Networks", "Software Engineering", "Web Technologies"];

export default function FinalDetailsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user: authUser } = useUser();
    const { formData, resetFormData } = useFacultyOnboarding();
    
    // Personal Details
    const [dateOfBirth, setDateOfBirth] = useState(formData.dateOfBirth || '');
    const [gender, setGender] = useState(formData.gender || '');
    const [address, setAddress] = useState(formData.address || '');

    // Professional Details
    const [collegeName, setCollegeName] = useState(formData.collegeName || '');
    const [facultyID, setFacultyID] = useState(formData.facultyID || '');
    const [department, setDepartment] = useState(formData.department || '');
    const [designation, setDesignation] = useState(formData.designation || '');
    const [qualification, setQualification] = useState(formData.qualification || '');
    const [experienceYears, setExperienceYears] = useState<number | ''>(formData.experienceYears || '');
    const [subjectsHandled, setSubjectsHandled] = useState<string[]>(formData.subjectsHandled || []);

    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!formData.uid || !formData.email) {
            toast.error("Account details are missing. Please start over.");
            router.push('/signup/faculty');
        }
    }, [formData.uid, formData.email, router]);
    
    const handleSubjectChange = (subject: string) => {
        setSubjectsHandled(prev => 
            prev.includes(subject) 
                ? prev.filter(s => s !== subject) 
                : [...prev, subject]
        );
    };

    const handleFinish = async () => {
        if (!dateOfBirth || !gender || !address || !collegeName || !facultyID || !department || !designation || !qualification || !experienceYears || subjectsHandled.length === 0) {
            toast.error("Please fill in all personal and professional details.");
            return;
        }
        if (!firestore || !formData.uid) {
             toast.error("Session expired. Please start the sign-up process again.");
             router.push('/signup/faculty');
             return;
        }

        setIsSubmitting(true);
        toast.info("Finalizing your setup...");

        const finalFacultyData = {
            ...formData,
            dateOfBirth,
            gender,
            address,
            collegeName,
            facultyID,
            department,
            designation,
            qualification,
            experienceYears: Number(experienceYears),
            subjectsHandled,
            role: 'faculty',
            createdAt: serverTimestamp()
        };
        
        const finalUserData = {
             id: formData.uid,
             name: formData.fullName,
             email: formData.email,
             role: 'faculty'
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

            // 2. Create the detailed faculty document.
            const facultyDocRef = doc(firestore, 'faculty', formData.uid);
            setDocumentNonBlocking(facultyDocRef, finalFacultyData, { merge: false });
            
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
            description="Provide your personal and academic information."
            step={3}
            totalSteps={3}
            onBack={() => router.push('/signup/faculty/step-2')}
        >
            <div className="space-y-6">
                <div className="space-y-4">
                    <h3 className="text-lg font-medium">Personal Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="dob">Date of Birth</Label>
                            <Input id="dob" type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} disabled={isSubmitting} />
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
                        <Textarea id="address" value={address} onChange={e => setAddress(e.target.value)} placeholder="Enter your city and state" disabled={isSubmitting} />
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="text-lg font-medium">Academic & Teaching Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="collegeName">College Name</Label>
                            <Input id="collegeName" value={collegeName} onChange={e => setCollegeName(e.target.value)} placeholder="Enter college name" disabled={isSubmitting}/>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="facultyID">Faculty ID</Label>
                            <Input id="facultyID" value={facultyID} onChange={e => setFacultyID(e.target.value)} placeholder="Enter faculty ID" disabled={isSubmitting}/>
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

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="qualification">Qualification</Label>
                             <Select onValueChange={setQualification} value={qualification} disabled={isSubmitting}>
                                <SelectTrigger id="qualification"><SelectValue placeholder="Select Qualification" /></SelectTrigger>
                                <SelectContent>{qualifications.map(q => <SelectItem key={q} value={q}>{q}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="experience">Years of Experience</Label>
                            <Input id="experience" type="number" value={experienceYears} onChange={e => setExperienceYears(Number(e.target.value))} placeholder="e.g., 5" disabled={isSubmitting} />
                        </div>
                    </div>

                    <div className="space-y-3">
                        <Label>Subject(s) Handled</Label>
                        <div className="grid grid-cols-2 gap-2 p-3 border rounded-md max-h-40 overflow-y-auto">
                            {allSubjects.map(subject => (
                                <div key={subject} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={subject}
                                        checked={subjectsHandled.includes(subject)}
                                        onCheckedChange={() => handleSubjectChange(subject)}
                                        disabled={isSubmitting}
                                    />
                                    <label htmlFor={subject} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                        {subject}
                                    </label>
                                </div>
                            ))}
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
