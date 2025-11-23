
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2, UploadCloud } from 'lucide-react';
import { useAuth, setDocumentNonBlocking, useFirestore } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc } from 'firebase/firestore';

const adminRoles = ['Super Admin', 'Department Admin', 'Exam Cell', 'Admissions Office', 'Library Admin'];

export default function AdminRegisterStep3Page() {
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
    toast.info("Creating admin account and setting up institution...");
    
    const savedData = JSON.parse(localStorage.getItem('adminRegistrationData') || '{}');
    const { email, password, name, institutionName, institutionCode, phone } = savedData;

    if (!email || !password || !name) {
        toast.error("Missing initial registration data. Please start over.");
        router.push('/admin/register');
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
            phone: phone,
            role: 'admin' as const,
            adminId: formData.get('adminId') as string,
            adminRole: formData.get('adminRole') as string,
            collegeName: institutionName,
            collegeCode: institutionCode,
            createdAt: new Date().toISOString(),
        };

        // Step 4: Create the Firestore document with the UID as the document ID
        const userDocRef = doc(firestore, 'users', uid);
        setDocumentNonBlocking(userDocRef, profileData);
        
        // Step 5: Clean up and let AuthGuard handle redirect
        localStorage.removeItem('adminRegistrationData');
        
        toast.success("Admin Account Created! Redirecting to dashboard...");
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
          <h3 className="font-semibold text-lg border-b pb-2">Your Role</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                  <Label htmlFor="adminRole">Admin Role</Label>
                  <Select name="adminRole"><SelectTrigger id="adminRole"><SelectValue placeholder="Select Role" /></SelectTrigger><SelectContent>{adminRoles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
              </div>
              <div className="space-y-2">
                  <Label htmlFor="adminId">Employee / Admin ID</Label>
                  <Input id="adminId" name="adminId" autoFocus required />
              </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-lg border-b pb-2">Institution Details</h3>
           <div className="space-y-2">
                <Label htmlFor="logo">Upload Institution Logo</Label>
                <div className="flex items-center justify-center w-full">
                    <label htmlFor="logo-upload" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted/80">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <UploadCloud className="w-8 h-8 mb-2 text-muted-foreground" />
                            <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                            <p className="text-xs text-muted-foreground">PNG, JPG, or SVG (MAX. 800x400px)</p>
                        </div>
                        <Input id="logo-upload" name="logo" type="file" className="hidden" />
                    </label>
                </div> 
            </div>
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="totalStudents">Total Expected Students</Label>
                    <Input id="totalStudents" name="totalStudents" type="number" placeholder="e.g., 5000" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="numDepartments">Number of Departments</Label>
                    <Input id="numDepartments" name="numDepartments" type="number" placeholder="e.g., 8" />
                </div>
           </div>
        </div>

      </CardContent>
      <CardFooter className="flex flex-col gap-4 p-6 pt-0">
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Admin Account & Setup'}
        </Button>
      </CardFooter>
    </form>
  );
}
