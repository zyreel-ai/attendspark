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
import { useAuth, useRecaptchaVerifier, useUser } from '@/firebase';
import { signInWithPhoneNumber, ConfirmationResult, signInAnonymously } from 'firebase/auth';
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
                    <div className="grid gap-2">
                        <Skeleton className="h-4 w-12" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                    <Skeleton className="h-10 w-full" />
                </CardContent>
                <div className="mb-4 text-center text-sm">
                   <Skeleton className="h-4 w-48 mx-auto" />
                </div>
            </Card>
        </main>
    )
}

export default function LoginPage() {
  const auth = useAuth();
  const { verifier: recaptchaVerifier, isRecaptchaLoading } = useRecaptchaVerifier();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isSigningInAnonymously, setIsSigningInAnonymously] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const isUiLoading = isUserLoading || isSendingOtp || isVerifyingOtp || isSigningInAnonymously;
  
  useEffect(() => {
    if (isUserLoading) return;

    if (user) {
      if (user.status === 'incomplete') {
        router.push('/onboarding/resume');
      } else if (user.role) {
        router.push(`/${user.role}/dashboard`);
      } else if (!user.role) {
        // This is an anonymous user, take them to role selection.
        router.push('/guest/role-selection');
      }
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (confirmationResult && timer > 0) {
        interval = setInterval(() => {
            setTimer(prevTimer => prevTimer - 1);
        }, 1000);
    } else if (timer <= 0 && confirmationResult) {
        setCanResend(true);
        setTimer(0);
        clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [confirmationResult, timer]);


  const handleSendOtp = async (isResend = false) => {
    if (!auth || !recaptchaVerifier) {
        toast.error("Authentication service not ready. Please wait a moment and try again.");
        return;
    }
    if (phoneNumber.length < 10) {
        toast.error("Please enter a valid 10-digit phone number.");
        return;
    }

    setIsSendingOtp(true);
    setCanResend(false);
    try {
        const fullPhoneNumber = `+91${phoneNumber}`;
        const result = await signInWithPhoneNumber(auth, fullPhoneNumber, recaptchaVerifier);
        setConfirmationResult(result);
        setTimer(60); 
        toast.success(isResend ? "OTP resent successfully!" : "OTP sent successfully!");
    } catch (error: any) {
        console.error("Error sending OTP:", error);
        recaptchaVerifier.render().catch(console.error);
        toast.error(error.message || "Failed to send OTP. Please try again.");
        setCanResend(true);
    } finally {
        setIsSendingOtp(false);
    }
  };

  const handleVerifyOtpAndSignIn = async () => {
    if (!confirmationResult) {
        toast.error("Please send an OTP first.");
        return;
    }
    if (otp.length !== 6) {
        toast.error("Please enter a valid 6-digit OTP.");
        return;
    }

    setIsVerifyingOtp(true);
    try {
        await confirmationResult.confirm(otp);
        toast.success("Signed in successfully!");
        // Let the useEffect hook handle redirection on user state change.
    } catch (error: any) {
        console.error("Error verifying OTP:", error);
        toast.error(error.message || "Invalid OTP. Please try again.");
        setIsVerifyingOtp(false);
    }
  };

  const handleAnonymousSignIn = async () => {
    if (!auth) {
      toast.error("Authentication service not ready.");
      return;
    }
    setIsSigningInAnonymously(true);
    try {
      await signInAnonymously(auth);
      toast.success("Signed in as guest!");
      router.push('/guest/role-selection'); // Redirect immediately after guest sign-in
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
              {confirmationResult ? "Enter the OTP sent to your phone." : "Sign in with your phone number."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
             {!confirmationResult ? (
                <div className="space-y-4 animate-fadeIn">
                     <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <div className="flex items-center gap-2">
                             <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-secondary text-sm h-10">
                                +91
                            </span>
                            <Input
                                id="phone"
                                type="tel"
                                placeholder="98765 43210"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                disabled={isUiLoading || isRecaptchaLoading}
                                className="rounded-l-none"
                                onKeyDown={(e) => e.key === 'Enter' && handleSendOtp()}
                            />
                        </div>
                    </div>
                    <Button onClick={() => handleSendOtp(false)} disabled={isUiLoading || isRecaptchaLoading} className="w-full">
                        {isRecaptchaLoading ? 'Initializing...' : isSendingOtp ? 'Sending OTP...' : 'Send OTP'}
                    </Button>
                </div>
             ) : (
                <div className="space-y-4 animate-fadeIn">
                    <div className="space-y-2">
                        <Label htmlFor="otp">Enter OTP</Label>
                        <Input
                            id="otp"
                            type="text"
                            placeholder="_ _ _ _ _ _"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            disabled={isUiLoading}
                            className="text-center tracking-[0.5em]"
                            onKeyDown={(e) => e.key === 'Enter' && handleVerifyOtpAndSignIn()}
                            autoComplete="one-time-code"
                        />
                    </div>
                    <Button onClick={handleVerifyOtpAndSignIn} disabled={isUiLoading} className="w-full">
                        {isVerifyingOtp ? 'Signing In...' : 'Sign In'}
                    </Button>
                    <div className="text-center text-sm">
                         {canResend ? (
                            <Button variant="link" onClick={() => handleSendOtp(true)} disabled={isUiLoading || isRecaptchaLoading}>
                                Resend OTP
                            </Button>
                        ) : timer > 0 ? (
                            <p className="text-muted-foreground">
                                Resend OTP in {timer}s
                            </p>
                        ) : (
                           <p className="text-muted-foreground">
                                You can now resend the OTP.
                            </p>
                        )}
                    </div>
                </div>
             )}
            <div className="relative my-2">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or</span>
                </div>
            </div>
             <Button variant="secondary" onClick={handleAnonymousSignIn} disabled={isUiLoading}>
                {isSigningInAnonymously ? 'Entering...' : 'Skip for now & Continue as Guest'}
             </Button>
          </CardContent>
          <div className="mb-4 text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="underline text-primary/90 hover:text-primary">
              Sign up
            </Link>
          </div>
        </Card>
    </main>
  );
}
