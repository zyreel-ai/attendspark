
'use client';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useState } from 'react';
import { useAuth, useRecaptchaVerifier } from '@/firebase';
import { signInWithPhoneNumber, signInAnonymously } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';

export default function LoginPage() {
    const router = useRouter();
    const auth = useAuth();
    const { verifier: recaptchaVerifier, isLoading: isRecaptchaLoading } = useRecaptchaVerifier();
    
    const [phoneNumber, setPhoneNumber] = useState('');
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const [isGuestLoading, setIsGuestLoading] = useState(false);

    const handleSendOtp = async () => {
        if (!auth || !recaptchaVerifier) {
            toast.error("Authentication service not ready. Please try again.");
            return;
        }
        if (phoneNumber.length < 10) {
            toast.error("Please enter a valid 10-digit phone number.");
            return;
        }

        setIsSendingOtp(true);
        
        try {
            const fullPhoneNumber = `+91${phoneNumber}`;
            const confirmationResult = await signInWithPhoneNumber(auth, fullPhoneNumber, recaptchaVerifier);
            
            // Store verificationId in session storage to be used on the next page
            window.sessionStorage.setItem('firebaseVerificationId', confirmationResult.verificationId);

            toast.success("OTP sent successfully!");
            router.push('/verify-otp');

        } catch (error: any) {
            console.error("Error sending OTP:", error);
            // This can happen if the phone number is not registered for the project (e.g. test numbers)
            if (error.code === 'auth/invalid-phone-number') {
                 toast.error("The phone number is not valid.");
            } else {
                toast.error(error.message || "Failed to send OTP. Please refresh and try again.");
            }
        } finally {
            setIsSendingOtp(false);
        }
    };
    
     const handleGuestLogin = async () => {
        if (!auth) {
            toast.error("Authentication service is not ready.");
            return;
        }
        setIsGuestLoading(true);
        try {
            await signInAnonymously(auth);
            toast.success("Entering guest mode...");
            router.push('/guest/role-selection');
        } catch (error: any) {
            console.error("Anonymous sign-in error:", error);
            toast.error("Could not start guest session. Please try again.");
        } finally {
            setIsGuestLoading(false);
        }
    };
    
    const isAnyLoading = isSendingOtp || isRecaptchaLoading || isGuestLoading;

    return (
        <OnboardingStepLayout
            title="Sign In"
            description="Enter your registered mobile number to receive a login OTP."
            step={1}
            totalSteps={1}
            onBack={() => router.push('/')}
        >
            <div className="space-y-4">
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
                            disabled={isAnyLoading}
                            className="rounded-l-none"
                        />
                    </div>
                </div>
                <Button onClick={handleSendOtp} disabled={isAnyLoading || !phoneNumber} className="w-full">
                    {isRecaptchaLoading ? 'Initializing...' : isSendingOtp ? 'Sending OTP...' : 'Send OTP'}
                </Button>
                
                 <div className="relative my-4">
                    <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
                    </div>
                </div>

                <Button variant="outline" className="w-full" onClick={handleGuestLogin} disabled={isAnyLoading}>
                    {isGuestLoading ? 'Starting...' : 'Explore as Guest'}
                </Button>
                
                 <div className="mt-4 text-center text-sm text-muted-foreground">
                    Don't have an account?{' '}
                    <Link href="/signup" className="underline text-primary/90 hover:text-primary">
                        Create an account
                    </Link>
                </div>
            </div>
        </OnboardingStepLayout>
    );
}
