'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useAuth,
  useFirestore,
  setDocumentNonBlocking,
  useUser,
} from '@/firebase';
import Header from '@/components/Header';
import LoadingSpinner from '@/components/LoadingSpinner';
import { toast } from 'sonner';

export default function SignupPage() {
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // This state specifically tracks if the current registration flow
  // was initiated by a Google sign-in that needs to be completed.
  const [isGoogleSignUpCompletion, setIsGoogleSignUpCompletion] = useState(false);

  useEffect(() => {
    // Redirect already logged-in and fully registered users.
    if (!isUserLoading && user && user.role) {
      router.push(`/${user.role}/dashboard`);
      return;
    }

    // Handle new Google Sign-in users who need to complete registration
    if (!isUserLoading && user && !user.role) {
      const isGoogleUser = user.providerData.some(p => p.providerId === 'google.com');
      if (isGoogleUser) {
        // Pre-fill form details from Google account
        setName(user.displayName || '');
        setEmail(user.email || '');
        setIsGoogleSignUpCompletion(true); // Flag that we're in the Google completion flow
      }
    }
  }, [user, isUserLoading, router]);

  const handleSignUp = async () => {
    if (!role) {
      toast.error('Please select a role.');
      return;
    }
    
    if (!auth || !firestore) {
        toast.error('Authentication service not ready. Please try again.');
        return;
    }

    setIsProcessing(true);
    
    try {
      let userId: string;
      let userName: string = name;
      let userEmail: string = email;

      // Scenario 1: Completing registration for a Google user
      if (isGoogleSignUpCompletion && user) {
          userId = user.uid;
      } 
      // Scenario 2: Standard email/password signup
      else {
          const userCredential = await createUserWithEmailAndPassword(
              auth,
              email,
              password
          );
          const newUser = userCredential.user;
          userId = newUser.uid;
          
          // Also update the auth profile display name
          await updateProfile(newUser, { displayName: name });
      }

      // Save user data to Firestore
      const userDocRef = doc(firestore, 'users', userId);
      const userData = {
          id: userId,
          name: userName,
          email: userEmail,
          role: role,
      };
      // Use non-blocking write. The redirection doesn't need to wait for this.
      setDocumentNonBlocking(userDocRef, userData, { merge: false });

      // Redirect to the appropriate dashboard
      router.push(`/${role}/dashboard`);

    } catch (error: any) {
      console.error('Error signing up:', error);
      if (error.code === 'auth/email-already-in-use') {
        toast.error('This email is already in use. Please sign in instead.');
      } else {
        toast.error(error.message || 'Failed to sign up. Please try again.');
      }
      setIsProcessing(false); // Only set to false on error
    }
  };
  
  // Show a loading spinner if we're still checking auth state, OR if we have an authenticated user
  // but are still waiting for their role to load (and it's not a Google sign-up completion flow).
  if (isUserLoading || (user && !user.role && !isGoogleSignUpCompletion)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }
  
  // If the user is logged in and has a role, they should be redirected.
  // This state should be brief, but this prevents the form from flashing on reloads.
  if (user && user.role) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center">
          <LoadingSpinner />
        </div>
      );
  }

  return (
     <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col items-center justify-center p-4">
        <Card className="w-full max-w-sm animate-slideUpAndFade">
          <CardHeader>
            <CardTitle className="text-xl">Sign Up</CardTitle>
            <CardDescription>
              {isGoogleSignUpCompletion ? "Please select your role to complete registration." : "Enter your information to create an account"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="Max Robinson"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isGoogleSignUpCompletion || isProcessing}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isGoogleSignUpCompletion || isProcessing}
                />
              </div>
              {!isGoogleSignUpCompletion && (
                  <div className="grid gap-2">
                      <Label htmlFor="password">Password</Label>
                      <Input
                          id="password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          disabled={isProcessing}
                      />
                  </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="role">Role</Label>
                <Select onValueChange={setRole} value={role} disabled={isProcessing}>
                  <SelectTrigger id="role">
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="student">Student</SelectItem>
                    <SelectItem value="faculty">Faculty</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleSignUp} type="submit" className="w-full" disabled={isProcessing}>
                {isProcessing ? 'Processing...' : (isGoogleSignUpCompletion ? "Complete Registration" : "Create an account")}
              </Button>
            </div>
            {!isGoogleSignUpCompletion && (
              <div className="mt-4 text-center text-sm">
                  Already have an account?{' '}
                  <Link href="/login" className="underline">
                  Sign in
                  </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
    
