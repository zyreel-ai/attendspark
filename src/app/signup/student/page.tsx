'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { useStudentOnboarding } from '@/context/StudentOnboardingContext';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function MobileVerificationPage() {
    const router = useRouter();
    const auth = useAuth();
    const { formData, updateFormData } = useStudentOnboarding();
    
    const [phoneNumber, setPhoneNumber] = useState(formData.phoneNumber || '');
    const [otp, setOtp] = useState('');
    const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
    const [timer, setTimer] = useState(60);
    const [canResend, setCanResend] = useState(false);

    const setupRecaptcha = () => {
        if (!auth) return;
        // Ensure RecaptchaVerifier is initialized only once
        if (!(window as any).recaptchaVerifier) {
            (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                'size': 'invisible',
            });
        }
    };
    
    useEffect(() => {
        setupRecaptcha();
    }, [auth]);

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (confirmationResult && timer > 0) {
            interval = setInterval(() => {
                setTimer(prevTimer => prevTimer - 1);
            }, 1000);
        } else if (timer === 0 && confirmationResult) {
            setCanResend(true);
            setTimer(60); // Reset timer for next cycle but don't start it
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
            setTimer(60); // Reset timer and trigger countdown effect
            toast.success(isResend ? "OTP resent successfully!" : "OTP sent successfully!");
        } catch (error: any) {
            console.error("Error sending OTP:", error);
            toast.error(error.message || "Failed to send OTP. Please try again.");
            setCanResend(true); // Allow retry on error
            
            // Force re-render of verifier on next attempt
            if ((window as any).recaptchaVerifier) {
              (window as any).recaptchaVerifier.clear();
            }
        } finally {
            setIsSendingOtp(false);
        }
    };

    const handleVerifyOtp = async () => {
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
            const verificationResult = await confirmationResult.confirm(otp);
            if (!verificationResult.user) {
                throw new Error("Phone number is already linked to another account.");
            }
            updateFormData({ 
                phoneNumber: `+91${phoneNumber}`,
                isPhoneVerified: true 
            });
            toast.success("Phone number verified!");
            router.push('/signup/student/step-2');
        } catch (error: any) {
            console.error("Error verifying OTP:", error);
            if (error.code === 'auth/credential-already-in-use') {
                 toast.error("This phone number is already linked to another account. Please sign in.");
                 setTimeout(() => router.push('/login'), 2000);
            } else {
                toast.error(error.message || "Invalid OTP. Please try again.");
            }
        } finally {
            setIsVerifyingOtp(false);
        }
    };

    return (
        <OnboardingStepLayout
            title="Verify Your Mobile Number"
            description="Let’s begin by verifying your phone number to secure your account."
            step={1}
            totalSteps={4}
            onBack={() => router.push('/signup')}
        >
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
                            disabled={!!confirmationResult || isSendingOtp}
                            className="rounded-l-none"
                        />
                    </div>
                </div>

                {!confirmationResult ? (
                    <Button onClick={() => handleSendOtp(false)} disabled={isSendingOtp} className="w-full">
                        {isSendingOtp ? 'Sending OTP...' : 'Send OTP'}
                    </Button>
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
                                onKeyDown={(e) => e.key === 'Enter' && handleVerifyOtp()}
                            />
                        </div>
                        <Button onClick={handleVerifyOtp} disabled={isVerifyingOtp} className="w-full">
                            {isVerifyingOtp ? 'Verifying...' : 'Verify & Continue'}
                        </Button>
                         <div className="text-center text-sm">
                           {canResend ? (
                                <Button variant="link" onClick={() => handleSendOtp(true)} disabled={isSendingOtp}>
                                    Resend OTP
                                </Button>
                            ) : (
                                <p className="text-muted-foreground">
                                    Resend OTP in {timer}s
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </OnboardingStepLayout>
    );
}
