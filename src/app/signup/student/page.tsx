'use client';
import { useRouter } from 'next/navigation';
import { useStudentOnboarding } from '@/context/StudentOnboardingContext';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import MobileVerificationForm from '@/components/auth/MobileVerificationForm';
import { User } from 'firebase/auth';
import { toast } from 'sonner';

export default function MobileVerificationPage() {
    const router = useRouter();
    const { formData, updateFormData } = useStudentOnboarding();

    const handleVerificationSuccess = (user: User) => {
        updateFormData({ 
            uid: user.uid,
            phoneNumber: user.phoneNumber, // It will be in +91 format from Firebase
            isPhoneVerified: true,
        });
        toast.success("Phone number verified!");
        router.push('/signup/student/step-2');
    };
    
    const initialPhoneNumber = formData.phoneNumber ? formData.phoneNumber.replace('+91', '') : '';

    return (
        <OnboardingStepLayout
            title="Student Sign-Up: Step 1"
            description="Verify your mobile number to get started."
            step={1}
            totalSteps={3}
            onBack={() => router.push('/signup')}
        >
            <MobileVerificationForm 
                onVerificationSuccess={handleVerificationSuccess}
                initialPhoneNumber={initialPhoneNumber}
            />
        </OnboardingStepLayout>
    );
}
