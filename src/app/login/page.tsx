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
import { signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useUser, useRecaptchaVerifier } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';

function AuthSkeleton() {
    return (
       <main className="flex min-h-screen w-full flex-col items-center justify-center bg-gray-900 p-4">
            <Card className="w-full max-w-sm bg-gray-800/20 border-gray-700">
                <CardHeader className="text-center">
                    <Skeleton className="h-8 w-48 mx-auto mb-2 pt-2 bg-gray-700" />
                    <Skeleton className="h-4 w-64 mx-auto bg-gray-700" />
                </CardHeader>
                <CardContent className="grid gap-4">
                    <div className="grid gap-2">
                        <Skeleton className="h-4 w-12 bg-gray-700" />
                        <Skeleton className="h-10 w-full bg-gray-700" />
                    </div>
                    <Skeleton className="h-10 w-full bg-gray-700" />
                </CardContent>
                <div className="mb-4 text-center text-sm">
                   <Skeleton className="h-4 w-48 mx-auto bg-gray-700" />
                </div>
            </Card>
        </main>
    )
}

export default function LoginPage() {
  const auth = useAuth();
  const getRecaptchaVerifier = useRecaptchaVerifier();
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
    const verifier = getRecaptchaVerifier();
    if (!auth || !verifier) {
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
        const result = await signInWithPhoneNumber(auth, fullPhoneNumber, verifier);
        setConfirmationResult(result);
        setTimer(60); 
        toast.success(isResend ? "OTP resent successfully!" : "OTP sent successfully!");
    } catch (error: any) {
        console.error("Error sending OTP:", error);
        toast.error(error.message || "Failed to send OTP. Please try again.");
        // In case of error, reset the verifier.
        verifier.render().catch(console.error);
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
     <main className="flex min-h-screen w-full flex-col items-center justify-center bg-gray-900 text-white p-4 relative overflow-hidden">
        <div className="absolute inset-0 aurora-background"></div>
        <Card className="w-full max-w-sm animate-fadeIn bg-gray-900/40 border-gray-700 backdrop-blur-lg z-10">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold pt-2">AttendSpark</CardTitle>
            <CardDescription className="text-gray-300">
              {confirmationResult ? "Enter the OTP sent to your phone." : "Sign in with your phone number."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
             {!confirmationResult ? (
                <div className="space-y-4 animate-fadeIn">
                     <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <div className="flex items-center gap-2">
                             <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-600 bg-gray-800 text-gray-300 text-sm h-10">
                                +91
                            </span>
                            <Input
                                id="phone"
                                type="tel"
                                placeholder="98765 43210"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                disabled={isLoading}
                                className="rounded-l-none bg-gray-900/80 border-gray-600 focus:ring-primary"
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
                            className="text-center tracking-[0.5em] bg-gray-900/80 border-gray-600 focus:ring-primary"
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
                            <p className="text-gray-400">
                                Resend OTP in {timer}s
                            </p>
                        ) : null}
                    </div>
                </div>
             )}
          </CardContent>
          <div className="mb-4 text-center text-sm text-gray-400">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="underline text-primary/90 hover:text-primary">
              Sign up
            </Link>
          </div>
        </Card>
    </main>
  );
}
