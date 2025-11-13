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

    useEffect(() => {
        if (!auth) return;
        const recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
            'size': 'invisible',
        });
        // @ts-ignore
        window.recaptchaVerifier = recaptchaVerifier;
    }, [auth]);

    const handleSendOtp = async () => {
        if (!auth) {
            toast.error("Authentication service not available.");
            return;
        }
        if (phoneNumber.length < 10) {
            toast.error("Please enter a valid 10-digit phone number.");
            return;
        }

        setIsSendingOtp(true);
        try {
            // @ts-ignore
            const verifier = window.recaptchaVerifier;
            const fullPhoneNumber = `+91${phoneNumber}`;
            const result = await signInWithPhoneNumber(auth, fullPhoneNumber, verifier);
            setConfirmationResult(result);
            toast.success("OTP sent successfully!");
        } catch (error: any) {
            console.error("Error sending OTP:", error);
            toast.error(error.message || "Failed to send OTP. Please try again.");
            // @ts-ignore
            window.recaptchaVerifier.render().then(widgetId => {
                // @ts-ignore
                grecaptcha.reset(widgetId);
            });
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
            await confirmationResult.confirm(otp);
            updateFormData({ 
                phoneNumber: `+91${phoneNumber}`,
                isPhoneVerified: true 
            });
            toast.success("Phone number verified!");
            router.push('/signup/student/step-2');
        } catch (error: any) {
            console.error("Error verifying OTP:", error);
            toast.error(error.message || "Invalid OTP. Please try again.");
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
        >
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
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
                    <Button onClick={handleSendOtp} disabled={isSendingOtp} className="w-full">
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
                            />
                        </div>
                        <Button onClick={handleVerifyOtp} disabled={isVerifyingOtp} className="w-full">
                            {isVerifyingOtp ? 'Verifying...' : 'Verify & Continue'}
                        </Button>
                    </div>
                )}
            </div>
        </OnboardingStepLayout>
    );
}
