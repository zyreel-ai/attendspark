'use client';
import { useRouter } from 'next/navigation';
import { useStudentOnboarding } from '@/context/StudentOnboardingContext';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import MobileVerificationForm from '@/components/auth/MobileVerificationForm';
import { ConfirmationResult } from 'firebase/auth';
import { toast } from 'sonner';

export default function MobileVerificationPage() {
    const router = useRouter();
    const { formData, updateFormData } = useStudentOnboarding();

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
        router.push('/signup/student/step-2');
    };
    
    // Extracting just the 10 digits for the form
    const initialPhoneNumber = formData.phoneNumber ? formData.phoneNumber.replace('+91', '') : '';

    return (
        <OnboardingStepLayout
            title="Verify Your Mobile Number"
            description="Let’s begin by verifying your phone number to secure your account."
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
