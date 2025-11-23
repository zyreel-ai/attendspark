
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useAuth, setDocumentNonBlocking, useFirestore } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc } from 'firebase/firestore';

const designations = ['Professor', 'Assistant Professor', 'Lecturer', 'Head of Department', 'Lab Assistant'];
const departments = ['Computer Science', 'Electrical Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Business Administration'];
const researchAreas = ['Artificial Intelligence', 'Machine Learning', 'Data Science', 'Blockchain', 'Cybersecurity', 'Robotics', 'Quantum Computing'];

export default function FacultyRegisterStep3Page() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!auth || !firestore) {
        toast.error("Auth service not available. Please try again later.");
        return;
    }
    
    setIsLoading(true);
    toast.info("Finalizing your faculty account...");
    
    const savedData = JSON.parse(localStorage.getItem('facultyRegistrationData') || '{}');
    const { email, password, name, phoneNumber } = savedData;

    if (!email || !password || !name) {
        toast.error("Missing initial registration data. Please start over.");
        router.push('/faculty/register');
        setIsLoading(false);
        return;
    }

    try {
        // Step 1: Create the user in Firebase Authentication
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        const uid = user.uid;

        // Step 2: Gather form data
        const formData = new FormData(e.target as HTMLFormElement);
        
        // Step 3: Construct the complete profile object with the correct UID
        const profileData = {
            id: uid,
            name: name,
            email: email,
            phone: phoneNumber,
            role: 'faculty' as const,
            facultyId: formData.get('employeeId') as string,
            department: formData.get('department') as string,
            designation: formData.get('designation') as string,
            subjectsHandled: (formData.get('researchAreas') as string).split(',').map(s => s.trim()),
            cabinNumber: formData.get('cabinNumber') as string,
            googleScholarLink: formData.get('googleScholarLink') as string,
            createdAt: new Date().toISOString(),
        };

        // Step 4: Create the Firestore document with the UID as the document ID
        const userDocRef = doc(firestore, 'users', uid);
        setDocumentNonBlocking(userDocRef, profileData);
        
        // Step 5: Clean up and let AuthGuard handle redirect
        localStorage.removeItem('facultyRegistrationData');

        toast.success("Faculty Account Created! Redirecting to your dashboard...");
        // AuthGuard will handle the redirect automatically. No router.push needed.

    } catch (error: any) {
        console.error("Account creation failed:", error);
        toast.error("Account Creation Failed", {
            description: error.code === 'auth/email-already-in-use' ? 'This email is already registered. Please log in.' : error.message,
        });
        setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleCreateAccount}>
      <CardContent className="space-y-6 max-h-[60vh] overflow-y-auto p-6 pt-0">
        
        <div className="space-y-4">
          <h3 className="font-semibold text-lg border-b pb-2">Professional Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                  <Label htmlFor="employeeId">Employee ID *</Label>
                  <Input id="employeeId" name="employeeId" autoFocus required />
              </div>
              <div className="space-y-2">
                  <Label htmlFor="designation">Designation *</Label>
                  <Select name="designation" required><SelectTrigger id="designation"><SelectValue placeholder="Select Designation" /></SelectTrigger><SelectContent>{designations.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select>
              </div>
               <div className="space-y-2 col-span-2">
                  <Label htmlFor="department">Department *</Label>
                  <Select name="department" required><SelectTrigger id="department"><SelectValue placeholder="Select Department" /></SelectTrigger><SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select>
              </div>
              <div className="space-y-2">
                  <Label htmlFor="cabinNumber">Cabin / Room Number</Label>
                  <Input id="cabinNumber" name="cabinNumber" placeholder="e.g., D-304" />
              </div>
               <div className="space-y-2">
                  <Label htmlFor="officeHours">Office Hours</Label>
                  <Input id="officeHours" name="officeHours" placeholder="e.g., Mon, Wed 2-4 PM" />
              </div>
          </div>
        </div>
        
        <div className="space-y-4">
           <h3 className="font-semibold text-lg border-b pb-2">Research & Academics</h3>
           <div className="grid grid-cols-1 gap-4">
               <div className="space-y-2">
                  <Label htmlFor="researchAreas">Research Areas / Subjects Teaching</Label>
                  <Input id="researchAreas" name="researchAreas" placeholder="AI, Machine Learning, Data Structures" />
                   <p className="text-xs text-muted-foreground">Separate with commas.</p>
              </div>
               <div className="space-y-2">
                  <Label htmlFor="googleScholarLink">Google Scholar Link</Label>
                  <Input id="googleScholarLink" name="googleScholarLink" placeholder="https://scholar.google.com/citations?user=..." />
              </div>
              <div className="space-y-2">
                  <Label htmlFor="orcidId">ORCID ID (Optional)</Label>
                  <Input id="orcidId" name="orcidId" placeholder="0000-0000-0000-0000" />
              </div>
              <div className="space-y-2">
                  <Label htmlFor="meetingLink">Preferred Meeting Link</Label>
                  <Input id="meetingLink" name="meetingLink" placeholder="https://meet.google.com/xyz-abcd-efg" />
              </div>
           </div>
        </div>

      </CardContent>
      <CardFooter className="flex flex-col gap-4 p-6 pt-0">
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Faculty Account'}
        </Button>
      </CardFooter>
    </form>
  );
}
