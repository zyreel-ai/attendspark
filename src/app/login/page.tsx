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
import { useAuth } from '@/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useUser } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';

function AuthSkeleton() {
    return (
       <main className="flex min-h-screen w-full flex-col items-center justify-center p-4">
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
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  
  const isLoading = isUserLoading || isSendingOtp || isVerifyingOtp;

  const setupRecaptcha = () => {
    if (!auth) return;
    if (!(window as any).recaptchaVerifier) {
        (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
            'size': 'invisible',
        });
    }
  };

  useEffect(() => {
    if (auth) {
        setupRecaptcha();
    }
  }, [auth]);

  useEffect(() => {
    if (isUserLoading) return;

    if (user) {
      if (user.status === 'incomplete') {
        router.push('/onboarding/resume');
      } else if (user.role) {
        router.push(`/${user.role}/dashboard`);
      }
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (confirmationResult && timer > 0) {
        interval = setInterval(() => {
            setTimer(prevTimer => prevTimer - 1);
        }, 1000);
    } else if (timer === 0 && confirmationResult) {
        setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [confirmationResult, timer]);


  const handleSendOtp = async (isResend = false) => {
    if (!auth) {
        toast.error("Authentication service not available.");
        return;
    }
    if (phoneNumber.length < 10) {
        toast.error("Please enter a valid 10-digit phone number.");
        return;
    }

    setIsSendingOtp(true);
    setCanResend(false);
    try {
        setupRecaptcha();
        const verifier = (window as any).recaptchaVerifier;
        const fullPhoneNumber = `+91${phoneNumber}`;
        const result = await signInWithPhoneNumber(auth, fullPhoneNumber, verifier);
        setConfirmationResult(result);
        setTimer(60); 
        toast.success(isResend ? "OTP resent successfully!" : "OTP sent successfully!");
    } catch (error: any) {
        console.error("Error sending OTP:", error);
        toast.error(error.message || "Failed to send OTP. Please try again.");
        setCanResend(true);
        if ((window as any).recaptchaVerifier) {
          (window as any).recaptchaVerifier.clear();
        }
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
        // On successful confirmation, onAuthStateChanged will trigger the redirect via the useEffect hook.
        toast.success("Signed in successfully!");
        // Let the useEffect handle the redirect
    } catch (error: any) {
        console.error("Error verifying OTP:", error);
        toast.error(error.message || "Invalid OTP. Please try again.");
        setIsVerifyingOtp(false);
    }
  };
  
  if (isUserLoading || user) {
    return <AuthSkeleton />;
  }
  
  return (
     <main className="flex min-h-screen w-full flex-col items-center justify-center p-4">
        <Card className="w-full max-w-sm animate-slideUpAndFade">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold pt-2">AttendSpark</CardTitle>
            <CardDescription>
              {confirmationResult ? "Enter the OTP sent to your phone." : "Sign in with your phone number."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
             {!confirmationResult ? (
                <div className="space-y-4">
                     <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <div className="flex items-center gap-2">
                             <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-muted-foreground text-sm h-10">
                                +91
                            </span>
                            <Input
                                id="phone"
                                type="tel"
                                placeholder="98765 43210"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                disabled={isLoading}
                                className="rounded-l-none"
                                onKeyDown={(e) => e.key === 'Enter' && handleSendOtp()}
                            />
                        </div>
                    </div>
                    <Button onClick={() => handleSendOtp()} disabled={isLoading} className="w-full">
                        {isSendingOtp ? 'Sending OTP...' : 'Send OTP'}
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
                            disabled={isLoading}
                            className="text-center tracking-[0.5em]"
                            onKeyDown={(e) => e.key === 'Enter' && handleVerifyOtpAndSignIn()}
                        />
                    </div>
                    <Button onClick={handleVerifyOtpAndSignIn} disabled={isLoading} className="w-full">
                        {isVerifyingOtp ? 'Signing In...' : 'Sign In'}
                    </Button>
                    <div className="text-center text-sm">
                         {canResend ? (
                            <Button variant="link" onClick={() => handleSendOtp(true)} disabled={isLoading}>
                                Resend OTP
                            </Button>
                        ) : timer > 0 ? (
                            <p className="text-muted-foreground">
                                Resend OTP in {timer}s
                            </p>
                        ) : null}
                    </div>
                     <Button variant="link" size="sm" onClick={() => setConfirmationResult(null)}>
                        Use a different number
                    </Button>
                </div>
             )}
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
