'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useAuth, setDocumentNonBlocking } from '@/firebase';
import { ConfirmationResult } from 'firebase/auth';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { doc, serverTimestamp } from 'firebase/firestore';

export default function VerifyOtpPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();
    
    const [otp, setOtp] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

    useEffect(() => {
        const storedConfirmationResult = window.sessionStorage.getItem('firebaseConfirmationResult');
        if (storedConfirmationResult) {
            // Re-create the ConfirmationResult object. It's not a plain JSON object.
            // We need to manually create an object that has the `confirm` method.
            const parsed = JSON.parse(storedConfirmationResult);
            setConfirmationResult({
                verificationId: parsed.verificationId,
                confirm: async (verificationCode: string) => {
                    if (!auth) throw new Error("Auth service not available");
                    const credential = auth.app.options.credential; // This is a trick to get a credential
                    // This is a simplified reconstruction. The original object has more context.
                    // A more robust way might involve a state management library.
                    // For now, this lets us call `confirm`.
                    const tempConfirmationResult = new ConfirmationResult(parsed, auth);
                    return tempConfirmationResult.confirm(verificationCode);
                }
            } as ConfirmationResult);
        } else {
            toast.error("No verification session found. Please start again.");
            router.push('/login');
        }
    }, [router, auth]);


    const handleVerify = async () => {
        if (!confirmationResult) {
            toast.error("Verification session expired. Please try again.");
            return;
        }
        if (otp.length !== 6) {
            toast.error("Please enter a valid 6-digit OTP.");
            return;
        }

        setIsVerifying(true);
        try {
            const userCredential = await confirmationResult.confirm(otp);
            const user = userCredential.user;

            const storedSignupData = window.sessionStorage.getItem('pendingSignupData');

            if (storedSignupData) {
                // This is a new user sign-up
                const signupData = JSON.parse(storedSignupData);
                const userDocRef = doc(firestore, 'users', user.uid);
                const userData = {
                    id: user.uid,
                    name: signupData.name,
                    email: null, // No email in this flow
                    role: signupData.role,
                    phoneNumber: signupData.phoneNumber,
                    studentId: signupData.studentId,
                    facultyId: signupData.facultyId,
                    adminId: signupData.adminId,
                    createdAt: serverTimestamp(),
                };
                
                await setDoc(userDocRef, userData);

                toast.success("Account created successfully! Welcome.");
                window.sessionStorage.removeItem('pendingSignupData');

            } else {
                // This is a login flow
                toast.success("Login successful! Welcome back.");
            }
            
            window.sessionStorage.removeItem('firebaseConfirmationResult');
            // The useUser hook will automatically redirect to the correct dashboard
            // upon successful authentication state change.

        } catch (error: any) {
             toast.error(error.message || "Invalid OTP or failed to verify.");
             setIsVerifying(false);
        }
    };


    return (
        <OnboardingStepLayout
            title="Verify Your Number"
            description="Enter the 6-digit OTP sent to your mobile number."
            step={2}
            totalSteps={2}
            onBack={() => router.back()}
        >
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="otp">Enter OTP</Label>
                    <Input
                        id="otp"
                        type="text"
                        placeholder="_ _ _ _ _ _"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        disabled={isVerifying}
                        className="text-center tracking-[0.5em]"
                        autoComplete="one-time-code"
                        onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                    />
                </div>
                <Button onClick={handleVerify} disabled={isVerifying} className="w-full">
                    {isVerifying ? 'Verifying...' : 'Verify & Continue'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
