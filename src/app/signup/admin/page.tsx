'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useFirestore, useRecaptchaVerifier, useAuth } from '@/firebase';
import { signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';

export default function AdminSignupPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();
    const { verifier: recaptchaVerifier, isLoading: isRecaptchaLoading } = useRecaptchaVerifier();

    const [name, setName] = useState('');
    const [adminId, setAdminId] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    
    const [isSendingOtp, setIsSendingOtp] = useState(false);

    const handleSendOtp = async () => {
        if (!auth || !recaptchaVerifier || !firestore) {
            toast.error("Authentication service not ready.");
            return;
        }
        if (phoneNumber.length < 10 || !name || !adminId) {
            toast.error("Please fill in your name, admin ID, and a valid 10-digit phone number.");
            return;
        }

        setIsSendingOtp(true);
        try {
            const fullPhoneNumber = `+91${phoneNumber}`;
            const confirmationResult = await signInWithPhoneNumber(auth, fullPhoneNumber, recaptchaVerifier);
            
            // Store details and confirmation result in session storage for the OTP page
            window.sessionStorage.setItem('firebaseConfirmationResult', JSON.stringify(confirmationResult));
            window.sessionStorage.setItem('pendingSignupData', JSON.stringify({ name, adminId, phoneNumber: fullPhoneNumber, role: 'admin' }));

            toast.success("OTP sent successfully!");
            router.push('/verify-otp');
            
        } catch (error: any) {
            console.error("Error sending OTP:", error);
            toast.error(error.message || "Failed to send OTP.");
            setIsSendingOtp(false);
        }
    };
    
    return (
        <OnboardingStepLayout
            title="Admin Sign-Up"
            description="Create your administrator account."
            step={2}
            totalSteps={2}
            onBack={() => router.push('/signup')}
        >
             <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" disabled={isSendingOtp} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="adminId">Admin ID</Label>
                    <Input id="adminId" value={adminId} onChange={e => setAdminId(e.target.value)} placeholder="Your official admin ID" disabled={isSendingOtp} />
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
                            disabled={isSendingOtp || isRecaptchaLoading}
                            className="rounded-l-none"
                        />
                    </div>
                </div>
                <Button onClick={handleSendOtp} disabled={isSendingOtp || isRecaptchaLoading || !name || !adminId || !phoneNumber} className="w-full">
                   {isRecaptchaLoading ? 'Initializing...' : isSendingOtp ? 'Sending OTP...' : 'Send OTP'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
