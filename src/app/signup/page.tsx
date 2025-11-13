'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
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
  const [isGoogleSignIn, setIsGoogleSignIn] = useState(false);

  useEffect(() => {
    if (!isUserLoading && user && firestore) {
       // Pre-fill form if user signed in with Google and is new
      const isNewGoogleUser = user.providerData.some(p => p.providerId === 'google.com') && !isGoogleSignIn;

      if (isNewGoogleUser) {
        const userDocRef = doc(firestore, 'users', user.uid);
        getDoc(userDocRef).then(docSnap => {
            if (!docSnap.exists()) {
                setName(user.displayName || '');
                setEmail(user.email || '');
                setIsGoogleSignIn(true);
            } else {
                // User already exists, redirect them
                const userData = docSnap.data();
                router.push(`/${userData.role}/dashboard`);
            }
        });
      } else if (!isGoogleSignIn && user) {
        // User is already logged in and not a new Google user, check role and redirect
        const userDocRef = doc(firestore, 'users', user.uid);
        getDoc(userDocRef).then(docSnap => {
            if (docSnap.exists()) {
                const userData = docSnap.data();
                if (userData.role) {
                    router.push(`/${userData.role}/dashboard`);
                }
            }
        });
      }
    }
  }, [user, isUserLoading, router, firestore, isGoogleSignIn]);

  const handleSignUp = async () => {
    if (!role) {
      toast.error('Please select a role.');
      return;
    }
    
    if (!auth || !firestore) {
        toast.error('Authentication service not ready. Please try again.');
        return;
    }
    
    // For new Google users, we just need to save their role
    if (isGoogleSignIn && user) {
        const userDocRef = doc(firestore, 'users', user.uid);
        const userData = {
            id: user.uid,
            name: name,
            email: email,
            role: role,
        };
        setDocumentNonBlocking(userDocRef, userData, { merge: false });
        router.push(`/${role}/dashboard`);
        return;
    }

    // Standard email/password signup
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      const newUser = userCredential.user;

      const userDocRef = doc(firestore, 'users', newUser.uid);
      const userData = {
        id: newUser.uid,
        name,
        email,
        role,
      };
      setDocumentNonBlocking(userDocRef, userData, { merge: false });

      router.push(`/${role}/dashboard`);
    } catch (error: any) {
      console.error('Error signing up:', error);
      if (error.code === 'auth/email-already-in-use') {
        toast.error('This email is already in use. Please sign in instead.');
      } else {
        toast.error('Failed to sign up. Please try again.');
      }
    }
  };
  
  if (isUserLoading && !user) {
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
              {isGoogleSignIn ? "Please select your role to complete registration." : "Enter your information to create an account"}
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
                  disabled={isGoogleSignIn}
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
                  disabled={isGoogleSignIn}
                />
              </div>
              {!isGoogleSignIn && (
                  <div className="grid gap-2">
                      <Label htmlFor="password">Password</Label>
                      <Input
                          id="password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                      />
                  </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="role">Role</Label>
                <Select onValueChange={setRole} value={role}>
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
              <Button onClick={handleSignUp} type="submit" className="w-full">
                {isGoogleSignIn ? "Complete Registration" : "Create an account"}
              </Button>
            </div>
            {!isGoogleSignIn && (
              <div className="mt-4 text-center text-sm">
                  Already have an account?{' '}
                  <Link href="/" className="underline">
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
