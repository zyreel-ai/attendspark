'use client';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth, useUser } from '@/firebase';
import { signInAnonymously } from 'firebase/auth';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';

function AuthSkeleton() {
    return (
       <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
            <Card className="w-full max-w-sm">
                <CardHeader className="text-center">
                    <Skeleton className="h-8 w-48 mx-auto mb-2 pt-2" />
                    <Skeleton className="h-4 w-64 mx-auto" />
                </CardHeader>
                <CardContent className="grid gap-4">
                    <Skeleton className="h-10 w-full" />
                </CardContent>
            </Card>
        </main>
    )
}

export default function LoginPage() {
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const [isSigningInAnonymously, setIsSigningInAnonymously] = useState(false);

  useEffect(() => {
    if (isUserLoading) return;

    if (user) {
        // If a user (including guest) exists, go to role selection to start.
        router.push('/guest/role-selection');
    }
  }, [user, isUserLoading, router]);

  const handleAnonymousSignIn = async () => {
    if (!auth) {
      toast.error("Authentication service not ready.");
      return;
    }
    setIsSigningInAnonymously(true);
    try {
      await signInAnonymously(auth);
      toast.success("Signed in as guest! Please select a role.");
      router.push('/guest/role-selection');
    } catch (error: any) {
      console.error("Anonymous sign-in error:", error);
      toast.error(error.message || "Could not sign in as guest.");
    } finally {
      setIsSigningInAnonymously(false);
    }
  };
  
  if (isUserLoading || user) {
    return <AuthSkeleton />;
  }
  
  return (
     <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
        <div className="absolute inset-0 aurora-background"></div>
        <Card className="w-full max-w-sm animate-fadeIn z-10 shadow-xl">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold pt-2">AttendSpark</CardTitle>
            <CardDescription>
              Testing & Construction Mode
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
             <Button 
                variant="default" 
                size="lg"
                onClick={handleAnonymousSignIn} 
                disabled={isSigningInAnonymously}
             >
                {isSigningInAnonymously ? 'Entering...' : 'Proceed to Test Dashboards'}
             </Button>
             <p className="text-center text-xs text-muted-foreground px-4">
                Click the button above to enter the app as a guest and explore the dashboards for different user roles.
             </p>
          </CardContent>
        </Card>
    </main>
  );
}
