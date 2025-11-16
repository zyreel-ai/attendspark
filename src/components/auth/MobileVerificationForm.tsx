'use client';
import { useState, useEffect } from 'react';
import { useAuth, useRecaptchaVerifier } from '@/firebase';
import { signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface MobileVerificationFormProps {
    onVerificationSuccess: (confirmationResult: ConfirmationResult, otp: string) => void;
    initialPhoneNumber?: string;
}

export default function MobileVerificationForm({ onVerificationSuccess, initialPhoneNumber = '' }: MobileVerificationFormProps) {
    const auth = useAuth();
    const recaptchaVerifier = useRecaptchaVerifier();
    
    const [phoneNumber, setPhoneNumber] = useState(initialPhoneNumber);
    const [otp, setOtp] = useState('');
    const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
    const [timer, setTimer] = useState(60);
    const [canResend, setCanResend] = useState(false);
    
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (confirmationResult && timer > 0) {
            interval = setInterval(() => {
                setTimer(prevTimer => prevTimer - 1);
            }, 1000);
        } else if (timer <= 0 && confirmationResult && !canResend) {
            setCanResend(true);
            setTimer(0);
        }
        return () => clearInterval(interval);
    }, [confirmationResult, timer, canResend]);


    const handleSendOtp = async (isResend = false) => {
        if (!auth || !recaptchaVerifier) {
            toast.error("Authentication service not ready. Please wait a moment and try again.");
            return;
        }
        if (phoneNumber.length < 10) {
            toast.error("Please enter a valid 10-digit phone number.");
            return;
        }

        setIsSendingOtp(true);
        setCanResend(false);
        try {
            const fullPhoneNumber = `+91${phoneNumber}`;
            // Sign in anonymously with phone number
            const result = await signInWithPhoneNumber(auth, fullPhoneNumber, recaptchaVerifier);
            setConfirmationResult(result);
            setTimer(60); 
            toast.success(isResend ? "OTP resent successfully!" : "OTP sent successfully!");
        } catch (error: any) {
            console.error("Error sending OTP:", error);
            toast.error(error.message || "Failed to send OTP. Please try again.");
            // In case of error, you might need to re-render the verifier
            recaptchaVerifier.render().catch(console.error);
            setCanResend(true); 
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
            // Here we just confirm the OTP. This signs in the user anonymously.
            const userCredential = await confirmationResult.confirm(otp);
            if (userCredential.user) {
                 // Instead of calling the old onVerificationSuccess, we now pass back the raw data needed for linking
                onVerificationSuccess(confirmationResult, otp);
            } else {
                 throw new Error("Could not retrieve user details after verification.");
            }
        } catch (error: any) {
             toast.error(error.message || "Invalid OTP. Please try again.");
             setIsVerifyingOtp(false);
        }
        // Don't set isVerifying to false here, as the parent component will navigate away
    };

     return (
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
                                autoComplete="one-time-code"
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
    );
}
