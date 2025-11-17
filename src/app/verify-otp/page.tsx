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
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';

export default function VerifyOtpPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();
    
    const [otp, setOtp] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

    useEffect(() => {
        const storedConfirmationResult = window.sessionStorage.getItem('firebaseConfirmationResult');
        if (storedConfirmationResult && auth) {
            const parsed = JSON.parse(storedConfirmationResult);
            // This is a simplified reconstruction to make the .confirm() method available.
            const tempResult = new ConfirmationResult(parsed, auth);
            setConfirmationResult(tempResult);
        } else {
            toast.error("No verification session found. Please start again.");
            router.push('/login');
        }
    }, [router, auth]);


    const handleVerify = async () => {
        if (!confirmationResult || !firestore) {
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
                const batch = writeBatch(firestore);

                // 1. Main user record
                const userDocRef = doc(firestore, 'users', user.uid);
                const userData = {
                    id: user.uid,
                    name: signupData.name,
                    email: null, // No email in this flow
                    role: signupData.role,
                    phoneNumber: signupData.phoneNumber,
                    createdAt: serverTimestamp(),
                };
                if(signupData.studentId) userData.studentId = signupData.studentId;
                if(signupData.facultyId) userData.facultyId = signupData.facultyId;
                if(signupData.adminId) userData.adminId = signupData.adminId;
                batch.set(userDocRef, userData);

                // 2. Role-specific record
                const roleCollection = `${signupData.role}s`;
                const roleDocRef = doc(firestore, roleCollection, user.uid);
                const roleData: Record<string, any> = {
                    uid: user.uid,
                    fullName: signupData.name,
                    phoneNumber: signupData.phoneNumber,
                    createdAt: serverTimestamp(),
                    isPhoneVerified: true
                };
                if(signupData.studentId) roleData.studentID = signupData.studentId;
                if(signupData.facultyId) roleData.facultyID = signupData.facultyId;
                if(signupData.adminId) roleData.adminID = signupData.adminId;

                batch.set(roleDocRef, roleData);
                
                await batch.commit();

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
                <Button onClick={handleVerify} disabled={isVerifying || otp.length !== 6} className="w-full">
                    {isVerifying ? 'Verifying...' : 'Verify & Continue'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
