
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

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

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    toast.info("Finalizing account... This is for demonstration.");
    
    // In a real app, you would collect all form data and save it to the database here.
    
    setTimeout(() => {
      // For this demo, we'll just redirect to a simulated success/login page.
      // In a real scenario, you'd log the user in and redirect to the dashboard.
      toast.success("Student Account Created Successfully!");
      router.push('/login');
      setIsLoading(false);
    }, 2000);
  };

  return (
    <Card className="w-full animate-slideUpAndFade z-10 bg-card/90 backdrop-blur-sm shadow-md">
      <form onSubmit={handleCreateAccount}>
        <CardHeader className="text-center p-6">
          <CardTitle className="text-2xl pt-2">Complete Your Profile</CardTitle>
          <CardDescription>Step 3/3: Academic & Personal Details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 max-h-[60vh] overflow-y-auto p-6">
          
          {/* Academic Details Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg border-b pb-2">Academic Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="studentId">Student ID / Roll Number</Label>
                    <Input id="studentId" autoFocus />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="enrollmentNumber">Enrollment Number</Label>
                    <Input id="enrollmentNumber" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="course">Course / Program</Label>
                    <Select><SelectTrigger id="course"><SelectValue placeholder="Select Course" /></SelectTrigger><SelectContent>{courses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="department">Branch / Department</Label>
                    <Input id="department" />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="semester">Semester / Year</Label>
                    <Select><SelectTrigger id="semester"><SelectValue placeholder="Select Semester" /></SelectTrigger><SelectContent>{semesters.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="section">Section / Division</Label>
                     <Select><SelectTrigger id="section"><SelectValue placeholder="Select Section" /></SelectTrigger><SelectContent>{sections.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
                </div>
                 <div className="space-y-2 col-span-1 md:col-span-2">
                    <Label htmlFor="batch">Batch / Academic Year</Label>
                    <Input id="batch" placeholder="e.g., 2023-2027" />
                </div>
            </div>
          </div>
          
           {/* Personal Details Section */}
          <div className="space-y-4">
             <h3 className="font-semibold text-lg border-b pb-2">Personal & Guardian Details</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label htmlFor="bloodGroup">Blood Group</Label>
                    <Select><SelectTrigger id="bloodGroup"><SelectValue placeholder="Select Group" /></SelectTrigger><SelectContent>{bloodGroups.map(bg => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}</SelectContent></Select>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="preferredName">Preferred Name / Nickname</Label>
                    <Input id="preferredName" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="pronouns">Pronouns</Label>
                     <Select><SelectTrigger id="pronouns"><SelectValue placeholder="Select Pronouns" /></SelectTrigger><SelectContent>{pronouns.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
                </div>
                 <div className="space-y-2 pt-6 flex items-center">
                    <Switch id="hostelResident" checked={isHostelResident} onCheckedChange={setIsHostelResident} />
                    <Label htmlFor="hostelResident" className="ml-3">Are you a Hostel Resident?</Label>
                </div>

                {isHostelResident && (
                    <>
                        <div className="space-y-2">
                            <Label htmlFor="hostelName">Hostel Name</Label>
                            <Input id="hostelName" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="roomNumber">Room Number</Label>
                            <Input id="roomNumber" />
                        </div>
                    </>
                )}
             </div>
          </div>
           {/* Emergency Contact Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg border-b pb-2">Emergency Contact</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="space-y-2">
                    <Label htmlFor="guardianName">Guardian Name</Label>
                    <Input id="guardianName" />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="guardianPhone">Guardian Phone</Label>
                    <Input id="guardianPhone" type="tel" />
                </div>
                 <div className="space-y-2 col-span-1 md:col-span-2">
                    <Label htmlFor="emergencyRelationship">Relationship</Label>
                    <Select><SelectTrigger id="emergencyRelationship"><SelectValue placeholder="Select Relationship" /></SelectTrigger><SelectContent>{contactRelationships.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
                </div>
            </div>
          </div>

           {/* Unique Fields Section */}
           <div className="space-y-4">
             <h3 className="font-semibold text-lg border-b pb-2">Additional Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 col-span-1 md:col-span-2">
                    <Label htmlFor="dietary">Dietary Restrictions</Label>
                    <Textarea id="dietary" placeholder="e.g., Vegan, Peanut Allergy..." />
                </div>
                <div className="space-y-2 col-span-1 md:col-span-2">
                    <Label htmlFor="skills">Skills / Interests</Label>
                    <Input id="skills" placeholder="e.g., AI, ML, Cricket, Music..." />
                     <p className="text-xs text-muted-foreground">Separate with commas.</p>
                </div>
              </div>
           </div>

        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Student Account'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
