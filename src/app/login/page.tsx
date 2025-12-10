
'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore, useUser } from '@/firebase';
import { ConfirmationResult, signInWithPhoneNumber, RecaptchaVerifier } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2, Phone, ShieldCheck, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import OtpInput from 'react-otp-input';

declare global {
    interface Window {
        recaptchaVerifier?: RecaptchaVerifier;
    }
}

export default function LoginPage() {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const auth = useAuth();
  const { user } = useUser();
  const router = useRouter();

  const confirmationResultRef = useRef<ConfirmationResult | null>(null);
  
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);

  const setupRecaptcha = useCallback(() => {
    if (!auth || !recaptchaContainerRef.current) return;
    
    window.recaptchaVerifier?.clear();

    const verifier = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
      'size': 'invisible',
      'callback': () => {},
      'expired-callback': () => {
        toast.info("reCAPTCHA expired. Please try sending the OTP again.");
      }
    });
    window.recaptchaVerifier = verifier;
    return verifier;
  }, [auth]);

  useEffect(() => {
    if (auth && !window.recaptchaVerifier) {
      setupRecaptcha();
    }
  }, [auth, setupRecaptcha]);
  
  useEffect(() => {
    // If the user is already logged in, the AuthGuard will handle the redirect.
    // This just prevents a logged-in user from seeing the login page at all.
    if (user) {
        // The AuthGuard will handle the correct redirect, we can push to a generic loading/home page.
        router.replace('/'); 
    }
  }, [user, router]);


  const onSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !auth) return;
    
    const appVerifier = window.recaptchaVerifier || setupRecaptcha();
    if (!appVerifier) {
      toast.error("reCAPTCHA not ready. Please wait a moment and try again.");
      return;
    }

    setLoading(true);

    try {
        const formattedPhoneNumber = `+91${phone}`;
        const confirmationResult = await signInWithPhoneNumber(auth, formattedPhoneNumber, appVerifier);
        confirmationResultRef.current = confirmationResult;
        setShowOtp(true);
        toast.success('OTP sent successfully!');
    } catch (error: any) {
        console.error("SMS Error:", error);
        toast.error(error.message || 'Failed to send OTP. Please check the number and try again.');
        setupRecaptcha(); // Reset on failure
    } finally {
        setLoading(false);
    }
  };

  const onOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || otp.length !== 6 || !confirmationResultRef.current) {
        if (!confirmationResultRef.current) {
            toast.error("Verification session expired. Please try sending an OTP again.");
            setShowOtp(false);
        }
        return;
    }

    setLoading(true);
    toast.info("Verifying OTP...");
    confirmationResultRef.current.confirm(otp)
      .then(async (result) => {
        toast.success(`Logged in successfully! Redirecting...`);
        // On successful login, redirect to the root.
        // The AuthGuard component will then handle redirecting the user to their correct dashboard.
        router.push('/');
      }).catch((error) => {
        console.error("OTP Error:", error);
        toast.error(error.code === 'auth/code-expired' ? 'The verification code has expired. Please send a new one.' : 'Invalid OTP. Please try again.');
        if (error.code === 'auth/code-expired') {
          setShowOtp(false);
          setOtp('');
        }
      }).finally(() => {
        setLoading(false);
      });
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center p-4 relative overflow-hidden aurora-background">
        <div id="recaptcha-container" ref={recaptchaContainerRef}></div>
        
        <Link href="/landing" passHref>
          <Button variant="ghost" size="icon" className="absolute top-4 left-4 z-20">
            <ArrowLeft className="h-6 w-6" />
          </Button>
        </Link>
        <div className="z-10 flex flex-col items-center text-center max-w-md w-full">
            <Card className="w-full animate-fadeIn">
                <CardHeader>
                    <div className="flex flex-col items-center text-center animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
                        <ShieldCheck className="h-12 w-12 text-primary mb-3"/>
                        <CardTitle className="text-2xl">Login to AttendSpark</CardTitle>
                    </div>
                </CardHeader>
                <CardContent className="animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
                    {!showOtp ? (
                         <form onSubmit={onSignInSubmit} className="space-y-4">
                            <div className="space-y-2 text-left">
                                <Label htmlFor="phone">Phone Number</Label>
                                <div className="relative flex items-center">
                                    <div className="absolute left-3 flex items-center pointer-events-none">
                                        <Phone className="h-4 w-4 text-muted-foreground" />
                                        <span className="ml-2 text-sm text-muted-foreground">+91</span>
                                    </div>
                                    <Input 
                                        id="phone" 
                                        name="phone" 
                                        type="tel" 
                                        placeholder="98765 43210" 
                                        value={phone} 
                                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} 
                                        required
                                        maxLength={10}
                                        className="pl-16"
                                    />
                                </div>
                            </div>
                            <Button type="submit" className="w-full" disabled={loading || phone.length !== 10}>
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Send OTP
                            </Button>
                        </form>
                    ) : (
                         <form onSubmit={onOtpSubmit} className="space-y-6 flex flex-col items-center">
                             <p className="text-sm text-muted-foreground animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>Enter the 6-digit code sent to +91{phone}</p>
                            <div className="animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
                                <OtpInput
                                    value={otp}
                                    onChange={setOtp}
                                    numInputs={6}
                                    containerStyle="justify-center gap-1 sm:gap-2"
                                    renderInput={(props) => (
                                        <input
                                            {...props}
                                            style={{ width: 'clamp(3rem, 12vw, 4rem)'}}
                                            className="h-14 sm:h-16 text-2xl font-semibold border-2 border-input rounded-md text-center focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                                        />
                                    )}
                                />
                            </div>
                            <div className="w-full animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
                                <Button type="submit" className="w-full" disabled={loading || otp.length !== 6}>
                                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Verify OTP & Log In
                                </Button>
                                <Button variant="link" size="sm" onClick={() => { setShowOtp(false); setOtp(''); }} disabled={loading} className="w-full mt-2">
                                    Use a different number
                                </Button>
                            </div>
                        </form>
                    )}
                </CardContent>
            </Card>
        </div>
    </main>
  );
}
