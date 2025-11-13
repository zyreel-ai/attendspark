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

export default function LoginPage() {
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // This state tracks if we have attempted redirection.
  const [didRedirect, setDidRedirect] = useState(false);

  useEffect(() => {
    // If loading is done, the user object is available, and we haven't redirected yet...
    if (!isUserLoading && user && !didRedirect) {
        if (user.role) {
            router.push(`/${user.role}/dashboard`);
            setDidRedirect(true); // Mark as redirected
        } else {
            // This condition is for users who have authenticated but whose Firestore role hasn't loaded yet.
            // By not redirecting to '/signup' immediately, we wait for the useUser hook to provide the role.
            // If the role never arrives (e.g., new Google user), the signup page will handle it.
        }
    }
    
    // A specific case for new Google sign-ups without a role.
    if (!isUserLoading && user && !user.role) {
        const isGoogleUser = user.providerData.some(p => p.providerId === 'google.com');
        if (isGoogleUser && !didRedirect) {
           router.push('/signup');
           setDidRedirect(true); // Mark as redirected
        }
    }
    
  }, [user, isUserLoading, router, didRedirect]);

  const handleSignIn = () => {
    initiateEmailSignIn(auth, email, password);
  };
  
  const handleGoogleSignIn = async () => {
    if (!auth) return;
    const provider = new GoogleAuthProvider();
    try {
        await signInWithPopup(auth, provider);
    } catch (error) {
        console.error("Error during Google sign-in:", error);
    }
  };

  // Show a loading spinner if we're still authenticating or if we have a user but are waiting for the role/redirection.
  if (isUserLoading || (user && !didRedirect)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }
  
  // Only show the login form if there is no user and loading is complete.
  if (!user && !isUserLoading) {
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

  // Fallback, in case redirection logic has a momentary lapse.
  return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <LoadingSpinner />
      </div>
    );
}
    
