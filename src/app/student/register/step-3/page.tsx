
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useAuth, setDocumentNonBlocking, useFirestore } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc } from 'firebase/firestore';


// Mock data for dropdowns
const courses = ['Computer Science', 'Electrical Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Business Administration'];
const semesters = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const sections = ['A', 'B', 'C', 'D'];
const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const pronouns = ['he/him', 'she/her', 'they/them'];
const contactRelationships = ['Father', 'Mother', 'Guardian', 'Brother', 'Sister'];


export default function StudentRegisterStep3Page() {
  const [isLoading, setIsLoading] = useState(false);
  const [isHostelResident, setIsHostelResident] = useState(false);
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
    toast.info("Finalizing account... This may take a moment.");
    
    const savedData = JSON.parse(localStorage.getItem('studentRegistrationData') || '{}');
    const { email, password, name, phoneNumber } = savedData;

    if (!email || !password || !name) {
        toast.error("Missing initial registration data. Please start over.");
        router.push('/student/register');
        setIsLoading(false);
        return;
    }

    try {
        // Step 1: Create the user in Firebase Authentication and get the UID
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        const uid = user.uid;

        // Step 2: Gather all form data
        const formData = new FormData(e.target as HTMLFormElement);
        
        // Step 3: Construct the complete profile object with the correct UID
        const profileData = {
            id: uid, // Use the actual UID from authentication
            name: name,
            email: email,
            phone: phoneNumber,
            role: 'student' as const,
            studentId: formData.get('studentId') as string,
            enrollmentNumber: formData.get('enrollmentNumber') as string,
            department: formData.get('course') as string,
            year: formData.get('semester') as string, 
            section: formData.get('section') as string,
            batch: formData.get('batch') as string,
            createdAt: new Date().toISOString(),
            deviceBound: false, // Initialize deviceBound status
            bloodGroup: formData.get('bloodGroup') as string,
            preferredName: formData.get('preferredName') as string,
            pronouns: formData.get('pronouns') as string,
            isHostelResident: formData.get('hostelResident') === 'on',
            hostelName: formData.get('hostelName') as string,
            roomNumber: formData.get('roomNumber') as string,
            guardianName: formData.get('guardianName') as string,
            guardianPhone: formData.get('guardianPhone') as string,
            emergencyRelationship: formData.get('emergencyRelationship') as string,
        };

        // Step 4: Create the Firestore document with the UID as the document ID
        const userDocRef = doc(firestore, 'users', uid);
        await setDocumentNonBlocking(userDocRef, profileData);
        
        // Step 5: Clean up and redirect
        localStorage.removeItem('studentRegistrationData');

        toast.success("Student Account Created! Redirecting...");
        // AuthGuard will handle the redirect to the onboarding page
        router.push('/student/onboarding');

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
          <h3 className="font-semibold text-lg border-b pb-2">Academic Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                  <Label htmlFor="studentId">Student ID / Roll Number *</Label>
                  <Input id="studentId" name="studentId" autoFocus required />
              </div>
              <div className="space-y-2">
                  <Label htmlFor="enrollmentNumber">Enrollment Number</Label>
                  <Input id="enrollmentNumber" name="enrollmentNumber" />
              </div>
              <div className="space-y-2">
                  <Label htmlFor="course">Course / Program *</Label>
                  <Select name="course" required><SelectTrigger id="course"><SelectValue placeholder="Select Course" /></SelectTrigger><SelectContent>{courses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
              </div>
               <div className="space-y-2">
                  <Label htmlFor="semester">Semester / Year *</Label>
                  <Select name="semester" required><SelectTrigger id="semester"><SelectValue placeholder="Select Semester" /></SelectTrigger><SelectContent>{semesters.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
              </div>
               <div className="space-y-2">
                  <Label htmlFor="section">Section / Division *</Label>
                   <Select name="section" required><SelectTrigger id="section"><SelectValue placeholder="Select Section" /></SelectTrigger><SelectContent>{sections.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
              </div>
               <div className="space-y-2 col-span-1 md:col-span-2">
                  <Label htmlFor="batch">Batch / Academic Year</Label>
                  <Input id="batch" name="batch" placeholder="e.g., 2023-2027" />
              </div>
          </div>
        </div>
        
        <div className="space-y-4">
           <h3 className="font-semibold text-lg border-b pb-2">Personal & Guardian Details</h3>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="space-y-2">
                  <Label htmlFor="bloodGroup">Blood Group</Label>
                  <Select name="bloodGroup"><SelectTrigger id="bloodGroup"><SelectValue placeholder="Select Group" /></SelectTrigger><SelectContent>{bloodGroups.map(bg => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}</SelectContent></Select>
              </div>
               <div className="space-y-2">
                  <Label htmlFor="preferredName">Preferred Name / Nickname</Label>
                  <Input id="preferredName" name="preferredName" />
              </div>
              <div className="space-y-2">
                  <Label htmlFor="pronouns">Pronouns</Label>
                   <Select name="pronouns"><SelectTrigger id="pronouns"><SelectValue placeholder="Select Pronouns" /></SelectTrigger><SelectContent>{pronouns.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
              </div>
               <div className="space-y-2 pt-6 flex items-center">
                  <Switch id="hostelResident" name="hostelResident" checked={isHostelResident} onCheckedChange={setIsHostelResident} />
                  <Label htmlFor="hostelResident" className="ml-3">Are you a Hostel Resident?</Label>
              </div>

              {isHostelResident && (
                  <>
                      <div className="space-y-2">
                          <Label htmlFor="hostelName">Hostel Name</Label>
                          <Input id="hostelName" name="hostelName" />
                      </div>
                      <div className="space-y-2">
                          <Label htmlFor="roomNumber">Room Number</Label>
                          <Input id="roomNumber" name="roomNumber" />
                      </div>
                  </>
              )}
           </div>
        </div>
        <div className="space-y-4">
          <h3 className="font-semibold text-lg border-b pb-2">Emergency Contact</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="space-y-2">
                  <Label htmlFor="guardianName">Guardian Name</Label>
                  <Input id="guardianName" name="guardianName" />
              </div>
               <div className="space-y-2">
                  <Label htmlFor="guardianPhone">Guardian Phone</Label>
                  <Input id="guardianPhone" name="guardianPhone" type="tel" />
              </div>
               <div className="space-y-2 col-span-1 md:col-span-2">
                  <Label htmlFor="emergencyRelationship">Relationship</Label>
                  <Select name="emergencyRelationship"><SelectTrigger id="emergencyRelationship"><SelectValue placeholder="Select Relationship" /></SelectTrigger><SelectContent>{contactRelationships.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
              </div>
          </div>
        </div>

         <div className="space-y-4">
           <h3 className="font-semibold text-lg border-b pb-2">Additional Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 col-span-1 md:col-span-2">
                  <Label htmlFor="dietary">Dietary Restrictions</Label>
                  <Textarea id="dietary" name="dietary" placeholder="e.g., Vegan, Peanut Allergy..." />
              </div>
              <div className="space-y-2 col-span-1 md:col-span-2">
                  <Label htmlFor="skills">Skills / Interests</Label>
                  <Input id="skills" name="skills" placeholder="e.g., AI, ML, Cricket, Music..." />
                   <p className="text-xs text-muted-foreground">Separate with commas.</p>
              </div>
            </div>
         </div>

      </CardContent>
      <CardFooter className="flex flex-col gap-4 p-6 pt-0">
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Student Account'}
        </Button>
      </CardFooter>
    </form>
  );
}

    