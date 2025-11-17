'use client';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { useRouter } from 'next/navigation';
import MobileVerificationForm from '@/components/auth/MobileVerificationForm';
import { User } from 'firebase/auth';
import { toast } from 'sonner';

export default function LoginPage() {
    const router = useRouter();

    const handleVerificationSuccess = (user: User) => {
        toast.success("Login Successful!");
        // The useUser hook will handle redirection to the correct dashboard
    };

    return (
        <OnboardingStepLayout
            title="Sign In"
            description="Enter your mobile number to receive a login OTP."
            step={1}
            totalSteps={1}
            onBack={() => router.push('/')}
        >
            <MobileVerificationForm 
                onVerificationSuccess={handleVerificationSuccess}
                isLoginFlow={true}
            />
        </OnboardingStepLayout>
    );
}
