'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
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
  initiateEmailSignUp,
} from '@/firebase';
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
                    <div className="mb-4 text-center text-sm">
                       <Skeleton className="h-4 w-48 mx-auto" />
                    </div>
                </Card>
            </main>
        </div>
    )
}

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
  const [showPassword, setShowPassword] = useState(false);
  
  useEffect(() => {
    // Redirect already logged-in and fully registered users.
    if (!isUserLoading && user && user.role) {
      router.push(`/${user.role}/dashboard`);
      return;
    }
  }, [user, isUserLoading, router]);

  const handleSignUp = () => {
    if (!role) {
      toast.error('Please select a role.');
      return;
    }
    
    if (!auth || !firestore) {
        toast.error('Authentication service not ready. Please try again.');
        return;
    }

    setIsProcessing(true);

    // This is a non-blocking call. The onAuthStateChanged listener in FirebaseProvider
    // will handle the user creation, profile update, and redirection.
    initiateEmailSignUp(auth, email, password, {
      name,
      role,
      firestore, // Pass firestore instance for profile creation
      onSuccess: (newUser) => {
        // The listener in provider will handle redirects, but we can do things here if needed
        // For example, analytics events.
        // We set processing to false only on error, because on success the page will redirect.
      },
      onError: (error) => {
        console.error('Error signing up:', error);
        if (error.code === 'auth/email-already-in-use') {
          toast.error('This email is already in use. Please sign in instead.');
        } else {
          toast.error(error.message || 'Failed to sign up. Please try again.');
        }
        setIsProcessing(false); // Re-enable the form on error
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
        <Card className="w-full max-w-sm animate-slideUpAndFade shadow-lg bg-card/60 backdrop-blur-xl">
          <CardHeader className="text-center">
            <h1 className="text-3xl font-bold text-primary">AttendSpark</h1>
            <CardTitle className="text-2xl pt-2">Create an Account</CardTitle>
            <CardDescription>
              Enter your information to get started.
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
                  disabled={isProcessing}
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
                {isProcessing ? 'Processing...' : 'Create an account'}
              </Button>
            </div>
            <div className="mt-4 text-center text-sm">
                Already have an account?{' '}
                <Link href="/login" className="underline">
                Sign in
                </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
    
