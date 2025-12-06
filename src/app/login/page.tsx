
'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { ConfirmationResult, signInWithPhoneNumber, RecaptchaVerifier } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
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
  const firestore = useFirestore();
  const router = useRouter();

  const confirmationResultRef = useRef<ConfirmationResult | null>(null);
  
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);

  // Set up reCAPTCHA on component mount
  const setupRecaptcha = useCallback(() => {
    if (!auth || !recaptchaContainerRef.current) return;
    
    // Cleanup previous instance if it exists
    if (window.recaptchaVerifier) {
      window.recaptchaVerifier.clear();
    }

    const verifier = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
      'size': 'invisible',
      'callback': () => {
        // reCAPTCHA solved, allow signInWithPhoneNumber.
      },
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


  const onSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !auth || !firestore) {
      return;
    }
    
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
    if (loading || otp.length !== 6 || !confirmationResultRef.current || !firestore) {
        if (!confirmationResultRef.current) {
            toast.error("Verification session expired. Please try sending an OTP again.");
            setShowOtp(false);
        }
        return;
    }

    setLoading(true);
    confirmationResultRef.current.confirm(otp)
      .then(async (result) => {
        const user = result.user;
        const userDocRef = doc(firestore, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
            toast.success(`Logged in successfully! Redirecting...`);
            const userProfile = userDocSnap.data();
            const role = userProfile.role;
            if (role) {
                // The AuthGuard will handle the final redirection logic.
                // We just need to navigate to a generic authenticated route.
                router.push(`/${role}/dashboard`); 
            } else {
                toast.error("User role not found. Redirecting to role selection.");
                router.push('/register');
            }
        } else {
             toast.error("User profile not found. Please complete registration.");
             router.push('/register');
        }
      }).catch((error) => {
        console.error("OTP Error:", error);
        if (error.code === 'auth/code-expired') {
            toast.error('The verification code has expired. Please send a new one.');
            setShowOtp(false);
            setOtp('');
        } else {
            toast.error('Invalid OTP. Please try again.');
        }
        setLoading(false);
      });
      // No finally block here, as redirection handles the state change
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
        <div id="recaptcha-container" ref={recaptchaContainerRef}></div>
        <div className="absolute inset-0 aurora-background"></div>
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
                 <CardContent className="animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
                    <p className="text-center text-sm text-muted-foreground">
                        Don't have an account?{' '}
                        <Link href="/register" className="underline font-semibold hover:text-primary">
                            Register Now
                        </Link>
                    </p>
                </CardContent>
            </Card>
        </div>
    </main>
  );
}

    