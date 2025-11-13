'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useStudentOnboarding } from '@/context/StudentOnboardingContext';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useUser } from '@/firebase';

const departments = ["Computer Science (CSE)", "Electronics & Communication (ECE)", "Artificial Intelligence & ML (AI & ML)", "Electrical Engineering (EEE)", "Mechanical Engineering (ME)", "Civil Engineering (CE)"];
const years = [1, 2, 3, 4];
const semesters = [1, 2, 3, 4, 5, 6, 7, 8];
const sections = ["A", "B", "C", "D", "E"];
const admissionYears = Array.from({ length: 7 }, (_, i) => new Date().getFullYear() - i);

export default function AcademicDetailsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user: authUser } = useUser();
    const { formData, updateFormData, resetFormData } = useStudentOnboarding();
    
    const [collegeName, setCollegeName] = useState(formData.collegeName || '');
    const [studentID, setStudentID] = useState(formData.studentID || '');
    const [department, setDepartment] = useState(formData.department || '');
    const [year, setYear] = useState<number | ''>(formData.year || '');
    const [semester, setSemester] = useState<number | ''>(formData.semester || '');
    const [section, setSection] = useState(formData.section || '');
    const [admissionYear, setAdmissionYear] = useState<number | ''>(formData.admissionYear || '');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!formData.uid) {
            toast.error("Account details are missing. Please start over.");
            router.push('/signup/student');
        }
    }, [formData.uid, router]);

    const handleFinish = async () => {
        if (!collegeName || !studentID || !department || !year || !semester || !section || !admissionYear) {
            toast.error("Please fill in all academic details.");
            return;
        }
        if (!firestore || !formData.uid) {
             toast.error("Session expired. Please start the sign-up process again.");
             router.push('/signup/student');
             return;
        }

        setIsSubmitting(true);
        toast.info("Finalizing your setup...");

        const finalStudentData = {
            ...formData,
            collegeName,
            studentID,
            department,
            year: Number(year),
            semester: Number(semester),
            section,
            admissionYear: Number(admissionYear),
            role: 'student',
            createdAt: serverTimestamp()
        };
        delete (finalStudentData as any).password;
        
        const finalUserData = {
            id: formData.uid,
            name: formData.fullName,
            email: formData.email,
            role: 'student'
        };
        
        try {
            if (!authUser) {
                throw new Error("Authentication session expired. Please log in.");
            }
            // 1. Create the generic user document first for role management.
            const userDocRef = doc(firestore, 'users', formData.uid);
            setDocumentNonBlocking(userDocRef, finalUserData, { merge: true });

            // 2. Create the detailed student document.
            const studentDocRef = doc(firestore, 'students', formData.uid);
            setDocumentNonBlocking(studentDocRef, finalStudentData, { merge: false });
            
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
            title="Academic Information"
            description="Help us connect your profile with your college and class."
            step={4}
            totalSteps={4}
            onBack={() => router.push('/signup/student/step-3')}
        >
            <div className="space-y-4">
                 <div className="space-y-2">
                    <Label htmlFor="collegeName">College Name</Label>
                    <Input id="collegeName" value={collegeName} onChange={e => setCollegeName(e.target.value)} placeholder="Enter your college name" disabled={isSubmitting} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="studentID">Student ID / Roll Number</Label>
                    <Input id="studentID" value={studentID} onChange={e => setStudentID(e.target.value)} placeholder="Enter your student ID" disabled={isSubmitting}/>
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
                        <Label htmlFor="admissionYear">Admission Year</Label>
                        <Select onValueChange={v => setAdmissionYear(Number(v))} value={String(admissionYear)} disabled={isSubmitting}>
                            <SelectTrigger id="admissionYear"><SelectValue placeholder="Select Year" /></SelectTrigger>
                            <SelectContent>{admissionYears.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="year">Year</Label>
                        <Select onValueChange={v => setYear(Number(v))} value={String(year)} disabled={isSubmitting}>
                            <SelectTrigger id="year"><SelectValue placeholder="Select" /></SelectTrigger>
                            <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="semester">Semester</Label>
                        <Select onValueChange={v => setSemester(Number(v))} value={String(semester)} disabled={isSubmitting}>
                            <SelectTrigger id="semester"><SelectValue placeholder="Select" /></SelectTrigger>
                            <SelectContent>{semesters.map(s => <SelectItem key={s} value={String(s)}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="section">Section</Label>
                        <Select onValueChange={setSection} value={section} disabled={isSubmitting}>
                            <SelectTrigger id="section"><SelectValue placeholder="Select" /></SelectTrigger>
                            <SelectContent>{sections.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                </div>
                
                <Button onClick={handleFinish} disabled={isSubmitting} className="w-full">
                    {isSubmitting ? 'Finishing Setup...' : 'Finish Setup'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
