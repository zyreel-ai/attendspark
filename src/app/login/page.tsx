
'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2, Phone } from 'lucide-react';
import Link from 'next/link';
import OtpInput from 'react-otp-input';

declare global {
    interface Window {
        confirmationResult?: ConfirmationResult;
    }
}

export default function LoginPage() {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const auth = useAuth();
  const router = useRouter();
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (!auth || showOtp || recaptchaVerifierRef.current) return;
    
    // Ensure the container is empty before rendering
    const recaptchaContainer = document.getElementById('recaptcha-container');
    if (recaptchaContainer) {
        recaptchaContainer.innerHTML = '';
        
        recaptchaVerifierRef.current = new RecaptchaVerifier(auth, recaptchaContainer, {
          'size': 'normal',
          'callback': () => {
            // reCAPTCHA solved, allow user to submit OTP
          },
          'expired-callback': () => {
            toast.error("reCAPTCHA expired. Please try again.");
          }
        });
        recaptchaVerifierRef.current.render();
    }
    
    return () => {
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
      }
    };
  }, [auth, showOtp]);


  const onSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !auth || !recaptchaVerifierRef.current) return;

    setLoading(true);

    const appVerifier = recaptchaVerifierRef.current;
    const formattedPhoneNumber = `+${phone}`;
    
    signInWithPhoneNumber(auth, formattedPhoneNumber, appVerifier)
      .then((confirmationResult) => {
        window.confirmationResult = confirmationResult;
        setShowOtp(true);
        toast.success('OTP sent successfully!');
      }).catch((error) => {
        console.error("SMS Error:", error);
        toast.error(error.message || 'Failed to send OTP. Please check the number and try again.');
        // In case of error, re-render reCAPTCHA
        if(recaptchaVerifierRef.current) {
          recaptchaVerifierRef.current.render().catch(console.error);
        }
      }).finally(() => {
        setLoading(false);
      });
  };

  const onOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || otp.length !== 6 || !window.confirmationResult) return;

    setLoading(true);
    window.confirmationResult.confirm(otp)
      .then((result) => {
        toast.success(`Logged in successfully!`);
        router.push('/role-selection'); // Redirect after successful login
      }).catch((error) => {
        console.error("OTP Error:", error);
        toast.error('Invalid OTP. Please try again.');
      }).finally(() => {
        setLoading(false);
      });
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
        <div className="absolute inset-0 aurora-background"></div>
        <div className="z-10 flex flex-col items-center text-center max-w-md w-full">
            <Card className="w-full animate-slideUpAndFade">
                <CardHeader>
                    <CardTitle>LOGIN</CardTitle>
                    <CardDescription>{showOtp ? 'Enter the OTP sent to your phone.' : 'Enter your phone number to log in.'}</CardDescription>
                </CardHeader>
                <CardContent>
                    {!showOtp ? (
                         <form onSubmit={onSignInSubmit} className="space-y-4">
                            <div className="space-y-2 text-left">
                                <Label htmlFor="phone">Phone Number</Label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input 
                                        id="phone" 
                                        name="phone" 
                                        type="tel" 
                                        placeholder="e.g., 919876543210" 
                                        value={phone} 
                                        onChange={(e) => setPhone(e.target.value)} 
                                        required
                                        className="pl-10"
                                    />
                                </div>
                            </div>
                            <div id="recaptcha-container" className="flex justify-center"></div>
                            <Button type="submit" className="w-full" disabled={loading || phone.length < 10}>
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Send OTP
                            </Button>
                        </form>
                    ) : (
                         <form onSubmit={onOtpSubmit} className="space-y-6 flex flex-col items-center">
                            <OtpInput
                                value={otp}
                                onChange={setOtp}
                                numInputs={6}
                                containerStyle="justify-center"
                                renderInput={(props) => (
                                    <input
                                        {...props}
                                        className="h-12 w-10 sm:w-12 text-lg border-2 border-input rounded-md text-center mx-1 focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                                    />
                                )}
                            />
                            <Button type="submit" className="w-full" disabled={loading || otp.length !== 6}>
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Verify OTP & Log In
                            </Button>
                             <Button variant="link" size="sm" onClick={() => { setShowOtp(false); setOtp(''); }} disabled={loading}>
                                Use a different number
                            </Button>
                        </form>
                    )}
                </CardContent>
                 <CardContent>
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
