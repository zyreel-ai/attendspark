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

    const handleVerificationSuccess = (confirmationResult: ConfirmationResult, otp: string) => {
        if (!confirmationResult.verificationId) {
            toast.error("Could not retrieve verification details.");
            return;
        }

        updateFormData({ 
            phoneNumber: `+91${formData.phoneNumber}`, // Ensure it's in E.164 format
            isPhoneVerified: true,
            verificationId: confirmationResult.verificationId,
            otp: otp
        });
        toast.success("Phone number verified!");
        router.push('/signup/faculty/step-2');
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
            <MobileVerificationForm 
                onVerificationSuccess={handleVerificationSuccess}
                initialPhoneNumber={initialPhoneNumber}
            />
        </OnboardingStepLayout>
    );
}
