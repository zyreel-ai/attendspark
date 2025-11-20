
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { useAuth, setDocumentNonBlocking, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';

export default function FacultySignupPage() {
  const [email, setEmail] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !facultyId || !password) {
      toast.error("Please fill all fields.");
      return;
    }
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      const tempName = email.split('@')[0];
      await updateProfile(user, { displayName: tempName });

      const userDocRef = doc(firestore, 'users', user.uid);
      const profileData = {
        id: user.uid,
        name: tempName,
        email: user.email,
        role: 'faculty',
        facultyId: facultyId
      };
      await setDocumentNonBlocking(userDocRef, profileData, {});
      
      router.push('/onboarding/personal-details');

    } catch (error: any) {
      console.error('Signup Error:', error);
      toast.error('Signup Failed', {
        description: error.message || 'Could not create account. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <OnboardingStepLayout
        title="Faculty Sign Up"
        description="Create your AttendSpark faculty account to get started."
        step={1}
        totalSteps={4}
    >
        <form onSubmit={handleSignup}>
            <div className="grid gap-4">
                <div className="space-y-2">
                    <Label htmlFor="facultyId">Faculty ID</Label>
                    <Input id="facultyId" required value={facultyId} onChange={(e) => setFacultyId(e.target.value)} disabled={isLoading} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoading} />
                </div>
                <div className="space-y-2 relative">
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" type={showPassword ? 'text' : 'password'} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} disabled={isLoading} className="pr-10" />
                     <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-7 h-7 w-7 text-muted-foreground"
                        onClick={() => setShowPassword(prev => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Account & Continue'}
                </Button>
            </div>
            <p className="text-xs text-center text-muted-foreground mt-4">
                Already have an account?{' '}
                <Link href="/login" className="underline hover:text-primary">
                    Login
                </Link>
            </p>
        </form>
    </OnboardingStepLayout>
  );
}
