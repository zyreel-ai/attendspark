'use client';
import { useState, useEffect } from 'react';
import { useAuth, useRecaptchaVerifier, useFirestore } from '@/firebase';
import { signInWithPhoneNumber, ConfirmationResult, User } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import Link from 'next/link';

interface MobileVerificationFormProps {
    onVerificationSuccess: (user: User) => void;
    initialPhoneNumber?: string;
    isLoginFlow?: boolean; // To differentiate between Login and Sign-up
}

export default function MobileVerificationForm({ 
    onVerificationSuccess, 
    initialPhoneNumber = '',
    isLoginFlow = false
}: MobileVerificationFormProps) {
    const auth = useAuth();
    const firestore = useFirestore();
    const { verifier: recaptchaVerifier, isLoading: isRecaptchaLoading } = useRecaptchaVerifier();
    
    const [phoneNumber, setPhoneNumber] = useState(initialPhoneNumber);
    const [otp, setOtp] = useState('');
    const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
    const [timer, setTimer] = useState(60);
    const [canResend, setCanResend] = useState(false);

    const isUiLoading = isSendingOtp || isVerifyingOtp;
    
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (confirmationResult && timer > 0) {
            interval = setInterval(() => {
                setTimer(prevTimer => prevTimer - 1);
            }, 1000);
        } else if (timer <= 0 && confirmationResult) {
            setCanResend(true);
            setTimer(0);
            clearInterval(interval);
        }
        return () => clearInterval(interval);
    }, [confirmationResult, timer]);

    const checkPhoneNumberExists = async (number: string): Promise<boolean> => {
        if (!firestore) return false;
        const usersRef = collection(firestore, 'users');
        const q = query(usersRef, where('phoneNumber', '==', `+91${number}`));
        const querySnapshot = await getDocs(q);
        return !querySnapshot.empty;
    };


    const handleSendOtp = async (isResend = false) => {
        if (!auth || !recaptchaVerifier || !firestore) {
            toast.error("Authentication service not ready. Please try again.");
            return;
        }
        if (phoneNumber.length < 10) {
            toast.error("Please enter a valid 10-digit phone number.");
            return;
        }

        setIsSendingOtp(true);
        setCanResend(false);

        const numberExists = await checkPhoneNumberExists(phoneNumber);

        if (isLoginFlow && !numberExists) {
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

        if (!isLoginFlow && numberExists) {
             toast.error(
                <div className="flex flex-col gap-2">
                    <span>This phone number is already registered.</span>
                    <Link href="/login" className="block w-full">
                        <Button size="sm" className="w-full">Go to Sign In</Button>
                    </Link>
                </div>, 
                { duration: 10000 }
            );
            setIsSendingOtp(false);
            return;
        }
        
        try {
            const fullPhoneNumber = `+91${phoneNumber}`;
            const result = await signInWithPhoneNumber(auth, fullPhoneNumber, recaptchaVerifier);
            setConfirmationResult(result);
            setTimer(60); 
            toast.success(isResend ? "OTP resent successfully!" : "OTP sent successfully!");
        } catch (error: any) {
            console.error("Error sending OTP:", error);
            // This is often a reCAPTCHA error, so we should guide the user to refresh.
            if (error.code === 'auth/invalid-verification-code') {
                toast.error("Invalid OTP, please try again.");
            } else {
                 toast.error("Failed to send OTP. Please refresh the page and try again.");
            }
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
            const userCredential = await confirmationResult.confirm(otp);
            if (userCredential.user) {
                onVerificationSuccess(userCredential.user);
            } else {
                 throw new Error("Could not retrieve user details after verification.");
            }
        } catch (error: any) {
             toast.error(error.message || "Invalid OTP. Please try again.");
             setIsVerifyingOtp(false);
        }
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
                            disabled={!!confirmationResult || isUiLoading || isRecaptchaLoading}
                            className="rounded-l-none"
                        />
                    </div>
                </div>

                {!confirmationResult ? (
                    <Button onClick={() => handleSendOtp(false)} disabled={isUiLoading || isRecaptchaLoading} className="w-full">
                        {isRecaptchaLoading ? 'Initializing...' : isSendingOtp ? 'Sending OTP...' : 'Send OTP'}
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
                                disabled={isUiLoading}
                                className="text-center tracking-[0.5em]"
                                onKeyDown={(e) => e.key === 'Enter' && handleVerifyOtp()}
                                autoComplete="one-time-code"
                            />
                        </div>
                        <Button onClick={handleVerifyOtp} disabled={isUiLoading} className="w-full">
                            {isVerifyingOtp ? 'Verifying...' : 'Verify & Continue'}
                        </Button>
                         <div className="text-center text-sm">
                           {canResend ? (
                                <Button variant="link" onClick={() => handleSendOtp(true)} disabled={isUiLoading || isRecaptchaLoading}>
                                    Resend OTP
                                </Button>
                            ) : timer > 0 ? (
                                <p className="text-muted-foreground">
                                    Resend OTP in {timer}s
                                </p>
                            ) : (
                               <p className="text-muted-foreground">
                                    You can now resend the OTP.
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>
    );
}
