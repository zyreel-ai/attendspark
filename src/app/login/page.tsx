'use client';
import Link from 'next/link';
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
import { useAuth, useUser } from '@/firebase';
import { initiateEmailSignIn } from '@/firebase/non-blocking-login';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import Header from '@/components/Header';
import LoadingSpinner from '@/components/LoadingSpinner';
import { toast } from 'sonner';


export default function LoginPage() {
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  useEffect(() => {
    // If loading is done and we have a user object...
    if (!isUserLoading && user) {
        // If user has a role, they are fully registered. Redirect to their dashboard.
        if (user.role) {
            router.push(`/${user.role}/dashboard`);
        } else {
            // If user exists but has NO role, they are likely a new social sign-in user
            // who needs to complete registration. Redirect to the signup page.
            const isSocialUser = user.providerData.some(p => p.providerId === 'google.com');
            if (isSocialUser) {
                router.push('/signup');
            } else {
                // This is an unlikely edge case (e.g., email user in auth but Firestore doc is missing).
                // Sending them to signup is a safe fallback.
                router.push('/signup');
            }
        }
    }
  }, [user, isUserLoading, router]);

  const handleSignIn = () => {
    if (!email || !password) {
        toast.error("Please enter both email and password.");
        return;
    }
    if (!auth) return;
    initiateEmailSignIn(auth, email, password);
  };
  
  const handleGoogleSignIn = async () => {
    if (!auth) return;
    const provider = new GoogleAuthProvider();
    try {
        await signInWithPopup(auth, provider);
        // After successful popup sign-in, the useEffect above will handle the redirection.
    } catch (error) {
        console.error("Error during Google sign-in:", error);
        toast.error("Failed to sign in with Google.");
    }
  };

  // If we are still checking for a user, or if a user is found (triggering the redirect in useEffect), show a loading spinner.
  // This prevents the login form from flashing for already logged-in users.
  if (isUserLoading || user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }
  
  // Only show the login form if loading is complete AND there is no user.
  return (
     <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col items-center justify-center p-4">
        <Card className="w-full max-w-sm animate-slideUpAndFade">
          <CardHeader>
            <CardTitle className="text-2xl">Login</CardTitle>
            <CardDescription>
              Enter your email below to login to your account
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button className="w-full" onClick={handleSignIn}>
              Sign in
            </Button>
            <Button variant="outline" className="w-full" onClick={handleGoogleSignIn}>
              Sign in with Google
            </Button>
          </CardContent>
          <div className="mb-4 text-center text-sm">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="underline">
              Sign up
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}