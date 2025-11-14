'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFacultyOnboarding } from '@/context/FacultyOnboardingContext';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import MobileVerificationForm from '@/components/auth/MobileVerificationForm';
import { ConfirmationResult } from 'firebase/auth';
import { toast } from 'sonner';

export default function MobileVerificationPage() {
    const router = useRouter();
    const { formData, updateFormData } = useFacultyOnboarding();
    const [isLoading, setIsLoading] = useState(false);

    const handleVerificationSuccess = async (confirmationResult: ConfirmationResult) => {
        setIsLoading(true);
        try {
            const userCredential = await confirmationResult.confirm(''); // OTP already checked
            const user = userCredential.user;
            
            if (!user) {
                throw new Error("Could not retrieve user details after verification.");
            }

            updateFormData({ 
                phoneNumber: user.phoneNumber!,
                isPhoneVerified: true 
            });
            toast.success("Phone number verified!");
            router.push('/signup/faculty/step-2');
        } catch (error: any) {
            console.error("Error confirming OTP:", error);
            if (error.code === 'auth/credential-already-in-use') {
                 toast.error("This phone number is already linked to another account. Please sign in.");
                 setTimeout(() => router.push('/login'), 2000);
            } else {
                toast.error(error.message || "An unexpected error occurred during verification.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const initialPhoneNumber = formData.phoneNumber ? formData.phoneNumber.replace('+91', '') : '';

    return (
        <OnboardingStepLayout
            title="Verify Your Mobile Number"
            description="We’ll start by confirming your phone number for secure access."
            step={1}
            totalSteps={4}
            onBack={() => router.push('/signup')}
        >
            {isLoading ? (
                <p>Verifying...</p>
            ) : (
                <MobileVerificationForm 
                    onVerificationSuccess={handleVerificationSuccess}
                    initialPhoneNumber={initialPhoneNumber}
                />
            )}
        </OnboardingStepLayout>
    );
}
