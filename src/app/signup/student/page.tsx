'use client';
import { useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import { useFirestore, setDocumentNonBlocking, useRecaptchaVerifier, useAuth } from '@/firebase';
import { signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { doc, serverTimestamp } from 'firebase/firestore';

export default function StudentSignupPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();
    const { verifier: recaptchaVerifier, isLoading: isRecaptchaLoading } = useRecaptchaVerifier();

    const [name, setName] = useState('');
    const [studentId, setStudentId] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState('');
    
    const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

    const isUiLoading = isSendingOtp || isVerifyingOtp;

    const handleSendOtp = async () => {
        if (!auth || !recaptchaVerifier || !firestore) {
            toast.error("Authentication service not ready.");
            return;
        }
        if (phoneNumber.length < 10 || !name || !studentId) {
            toast.error("Please fill in your name, student ID, and a valid 10-digit phone number.");
            return;
        }

        setIsSendingOtp(true);
        try {
            const fullPhoneNumber = `+91${phoneNumber}`;
            const result = await signInWithPhoneNumber(auth, fullPhoneNumber, recaptchaVerifier);
            setConfirmationResult(result);
            toast.success("OTP sent successfully!");
        } catch (error: any) {
            console.error("Error sending OTP:", error);
            toast.error(error.message || "Failed to send OTP.");
        } finally {
            setIsSendingOtp(false);
        }
    };
    
    const handleVerifyAndFinish = async () => {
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
            const userCredential = await confirmationResult.confirm(otp);
            const user = userCredential.user;

            const userDocRef = doc(firestore, 'users', user.uid);
            const userData = {
                id: user.uid,
                name: name,
                email: null, // No email in this flow
                role: 'student',
                phoneNumber: user.phoneNumber,
                studentId: studentId,
                createdAt: serverTimestamp(),
            };
            setDocumentNonBlocking(userDocRef, userData);
            
            toast.success("Account created successfully! Welcome.");
            // The useUser hook will redirect to dashboard on successful login
        } catch (error: any) {
             toast.error(error.message || "Invalid OTP or failed to create account.");
             setIsVerifyingOtp(false);
        }
    };

    return (
        <OnboardingStepLayout
            title="Student Sign-Up"
            description="Create your student account to get started."
            step={2}
            totalSteps={2}
            onBack={() => router.push('/signup')}
        >
             <div className="space-y-4">
                 {!confirmationResult ? (
                     <>
                        <div className="space-y-2">
                            <Label htmlFor="name">Full Name</Label>
                            <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" disabled={isUiLoading} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="studentId">Student ID</Label>
                            <Input id="studentId" value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="Your student ID / roll number" disabled={isUiLoading} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="phone">Phone Number</Label>
                             <div className="flex items-center gap-2">
                                <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-secondary text-sm h-10">+91</span>
                                <Input
                                    id="phone"
                                    type="tel"
                                    placeholder="98765 43210"
                                    value={phoneNumber}
                                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                    disabled={isUiLoading || isRecaptchaLoading}
                                    className="rounded-l-none"
                                />
                            </div>
                        </div>
                        <Button onClick={handleSendOtp} disabled={isUiLoading || isRecaptchaLoading || !name || !studentId || !phoneNumber} className="w-full">
                           {isRecaptchaLoading ? 'Initializing...' : isSendingOtp ? 'Sending OTP...' : 'Send OTP'}
                        </Button>
                    </>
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
                                disabled={isVerifyingOtp}
                                className="text-center tracking-[0.5em]"
                                autoComplete="one-time-code"
                            />
                        </div>
                        <Button onClick={handleVerifyAndFinish} disabled={isVerifyingOtp} className="w-full">
                            {isVerifyingOtp ? 'Verifying...' : 'Verify & Create Account'}
                        </Button>
                    </div>
                 )}
            </div>
        </OnboardingStepLayout>
    );
}
