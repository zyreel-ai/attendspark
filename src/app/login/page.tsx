'use client';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useState } from 'react';
import { useAuth, useRecaptchaVerifier, useFirestore } from '@/firebase';
import { signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';

export default function LoginPage() {
    const router = useRouter();
    const auth = useAuth();
    const firestore = useFirestore();
    const { verifier: recaptchaVerifier, isLoading: isRecaptchaLoading } = useRecaptchaVerifier();
    
    const [phoneNumber, setPhoneNumber] = useState('');
    const [isSendingOtp, setIsSendingOtp] = useState(false);

    const handleSendOtp = async () => {
        if (!auth || !recaptchaVerifier || !firestore) {
            toast.error("Authentication service not ready. Please try again.");
            return;
        }
        if (phoneNumber.length < 10) {
            toast.error("Please enter a valid 10-digit phone number.");
            return;
        }

        setIsSendingOtp(true);
        
        const usersRef = collection(firestore, 'users');
        const q = query(usersRef, where('phoneNumber', '==', `+91${phoneNumber}`));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            toast.error(
                 <div className="flex flex-col gap-2">
                    <span>This phone number is not registered.</span>
                    <Link href="/signup" className="block w-full">
                        <Button size="sm" className="w-full">Go to Sign Up</Button>
                    </Link>
                </div>, 
                { duration: 10000 }
            );
            setIsSendingOtp(false);
            return;
        }

        try {
            const fullPhoneNumber = `+91${phoneNumber}`;
            const confirmationResult = await signInWithPhoneNumber(auth, fullPhoneNumber, recaptchaVerifier);
            
            // Store confirmation result in session storage to be used on the next page
            window.sessionStorage.setItem('firebaseConfirmationResult', JSON.stringify(confirmationResult));

            toast.success("OTP sent successfully!");
            router.push('/verify-otp');

        } catch (error: any) {
            console.error("Error sending OTP:", error);
            toast.error(error.message || "Failed to send OTP. Please refresh and try again.");
        } finally {
            setIsSendingOtp(false);
        }
    };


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
                            disabled={isSendingOtp || isRecaptchaLoading}
                            className="rounded-l-none"
                        />
                    </div>
                </div>
                <Button onClick={handleSendOtp} disabled={isSendingOtp || isRecaptchaLoading || !phoneNumber} className="w-full">
                    {isRecaptchaLoading ? 'Initializing...' : isSendingOtp ? 'Sending OTP...' : 'Send OTP'}
                </Button>
                 <div className="mt-4 text-center text-sm text-muted-foreground">
                    Don't have an account?{' '}
                    <Link href="/signup" className="underline text-primary/90 hover:text-primary">
                        Sign up
                    </Link>
                </div>
            </div>
        </OnboardingStepLayout>
    );
}
