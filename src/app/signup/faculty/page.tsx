'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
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
  useAuth,
  useFirestore,
  useUser,
  initiateEmailSignUp,
} from '@/firebase';
import Header from '@/components/Header';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';


function AuthSkeleton() {
    return (
       <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex flex-1 flex-col items-center justify-center p-4">
                <Card className="w-full max-w-sm">
                    <CardHeader className="text-center">
                        <Skeleton className="h-8 w-48 mx-auto mb-2" />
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
                         <div className="grid gap-2">
                            <Skeleton className="h-4 w-16" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <Skeleton className="h-10 w-full" />
                    </CardContent>
                </Card>
            </main>
        </div>
    )
}

export default function FacultySignupPage() {
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const role = 'faculty';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  useEffect(() => {
    if (!isUserLoading && user && user.role) {
      router.push(`/${user.role}/dashboard`);
    }
  }, [user, isUserLoading, router]);

  const handleSignUp = () => {
    if (!name || !email || !password) {
        toast.error("Please fill in all fields.");
        return;
    }
    
    if (!auth || !firestore) {
        toast.error('Authentication service not ready. Please try again.');
        return;
    }

    setIsProcessing(true);

    initiateEmailSignUp(auth, email, password, {
      name,
      role,
      firestore,
      onSuccess: () => {
        // The useUser hook will handle the redirect.
      },
      onError: (error) => {
        console.error('Error signing up:', error);
        if (error.code === 'auth/email-already-in-use') {
          toast.error('This email is already in use. Please sign in instead.');
        } else if (error.code === 'auth/weak-password') {
          toast.error('Password is too weak. It should be at least 6 characters long.');
        }
        else {
          toast.error(error.message || 'Failed to sign up. Please try again.');
        }
        setIsProcessing(false);
      }
    });
  };
  
  if (isUserLoading || (user && user.role)) {
    return <AuthSkeleton />;
  }

  return (
     <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col items-center justify-center p-4">
        <Card className="w-full max-w-sm animate-slideUpAndFade bg-card/60 backdrop-blur-xl">
          <CardHeader className="text-center">
            <CardTitle className="text-xl pt-2">Create Faculty Account</CardTitle>
            <CardDescription>
              Enter your information to register as a Faculty Member.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  placeholder="Dr. Robinson"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isProcessing}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="prof@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isProcessing}
                />
              </div>
              <div className="grid gap-2">
                  <Label htmlFor="password">Password</Label>
                   <div className="relative">
                      <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          disabled={isProcessing}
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
              <Button onClick={handleSignUp} type="submit" className="w-full" disabled={isProcessing}>
                {isProcessing ? 'Creating Account...' : 'Create Faculty Account'}
              </Button>
            </div>
            <div className="mt-4 text-center text-sm">
                <Link href="/signup" className="underline inline-flex items-center">
                  <ArrowLeft className="h-3 w-3 mr-1" /> Back to role selection
                </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
