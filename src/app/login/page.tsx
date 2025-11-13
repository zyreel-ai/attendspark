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
import Header from '@/components/Header';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Eye, EyeOff } from 'lucide-react';

function AuthSkeleton() {
    return (
       <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex flex-1 flex-col items-center justify-center p-4">
                <Card className="w-full max-w-sm">
                    <CardHeader>
                        <Skeleton className="h-8 w-24 mb-2" />
                        <Skeleton className="h-4 w-full" />
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <div className="grid gap-2">
                            <Skeleton className="h-4 w-12" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <div className="grid gap-2">
                            <Skeleton className="h-4 w-16" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <Skeleton className="h-10 w-full" />
                    </CardContent>
                    <div className="mb-4 text-center text-sm">
                       <Skeleton className="h-4 w-48 mx-auto" />
                    </div>
                </Card>
            </main>
        </div>
    )
}

export default function LoginPage() {
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  useEffect(() => {
    // If loading is done and we have a user object...
    if (!isUserLoading && user) {
        // If user has a role, they are fully registered. Redirect to their dashboard.
        if (user.role) {
            router.push(`/${user.role}/dashboard`);
        } else {
            // If user exists but has NO role, they are likely a new user
            // who needs to complete registration. Redirect to the signup page.
            router.push('/signup');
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
  
  if (isUserLoading || user) {
    return <AuthSkeleton />;
  }
  
  // Only show the login form if loading is complete AND there is no user.
  return (
     <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col items-center justify-center p-4">
        <Card className="w-full max-w-sm animate-slideUpAndFade shadow-lg bg-card/60 backdrop-blur-xl">
          <CardHeader className="text-center">
            <h1 className="text-3xl font-bold text-primary">AttendSpark</h1>
            <CardTitle className="text-2xl pt-2">Sign In</CardTitle>
            <CardDescription>
              Please enter your credentials to access your account.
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
                <div className="flex items-center">
                    <Label htmlFor="password">Password</Label>
                    <Link
                        href="/forgot-password"
                        className="ml-auto inline-block text-sm underline"
                    >
                        Forgot your password?
                    </Link>
                </div>
                 <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5 transition-opacity" />
                    ) : (
                      <Eye className="h-5 w-5 transition-opacity" />
                    )}
                  </button>
                </div>
            </div>
            <Button className="w-full" onClick={handleSignIn}>
              Continue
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
