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
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Eye, EyeOff } from 'lucide-react';

function AuthSkeleton() {
    return (
       <div className="flex min-h-screen w-full flex-col items-center justify-center p-4">
            <Card className="w-full max-w-sm">
                <CardHeader className="text-center">
                    <Skeleton className="h-8 w-48 mx-auto mb-2 pt-2" />
                    <Skeleton className="h-4 w-64 mx-auto" />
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
  const [isProcessing, setIsProcessing] = useState(false);
  
  // This derived state is true if we are in any loading state.
  const isLoading = isUserLoading || isProcessing;

  useEffect(() => {
    // Redirect only when loading is complete and user data is available
    if (!isUserLoading && user && user.role) {
      router.push(`/${user.role}/dashboard`);
    }
  }, [user, isUserLoading, router]);

  const handleSignIn = () => {
    if (!email || !password) {
        toast.error("Please enter both email and password.");
        return;
    }
    if (!auth) return;
    setIsProcessing(true);
    initiateEmailSignIn(auth, email, password, {
      onSuccess: () => {
        // The useUser hook will handle the redirect. We don't need to do anything here.
        // We keep isProcessing true to allow the auth state to propagate.
      },
      onError: (error) => {
        setIsProcessing(false);
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
          toast.error("Invalid email or password. Please try again.");
        } else {
          toast.error(error.message || "An unknown error occurred.");
        }
      }
    });
  };
  
  // Show skeleton if user is loading OR if user exists but their role isn't loaded yet.
  if (isUserLoading || (user && !user.role)) {
    return <AuthSkeleton />;
  }
  
  return (
     <main className="flex min-h-screen w-full flex-col items-center justify-center p-4">
        <Card className="w-full max-w-sm animate-slideUpAndFade bg-card/60 backdrop-blur-xl shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold pt-2">AttendSpark</CardTitle>
            <CardDescription>
              Sign in to access your dashboard.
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
                disabled={isLoading}
                onKeyDown={(e) => e.key === 'Enter' && handleSignIn()}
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
                    disabled={isLoading}
                    className="pr-10"
                    onKeyDown={(e) => e.key === 'Enter' && handleSignIn()}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground transition-opacity"
                    disabled={isLoading}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
            </div>
            <Button className="w-full" onClick={handleSignIn} disabled={isLoading}>
              {isLoading ? "Signing In..." : "Continue"}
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
  );
}
