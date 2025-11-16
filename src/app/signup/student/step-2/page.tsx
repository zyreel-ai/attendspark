'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStudentOnboarding } from '@/context/StudentOnboardingContext';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function AccountDetailsPage() {
    const router = useRouter();
    const { formData, updateFormData } = useStudentOnboarding();

    const [fullName, setFullName] = useState(formData.fullName || '');
    const [email, setEmail] = useState(formData.email || '');
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if (!formData.isPhoneVerified) {
            toast.error("Please verify your phone number first.");
            router.push('/signup/student');
        }
    }, [formData.isPhoneVerified, router]);

    const handleNext = async () => {
        if (!fullName || !email) {
            toast.error("Please fill in all fields.");
            return;
        }

        setIsProcessing(true);
        
        updateFormData({
            fullName,
            email,
        });
        
        toast.success("Account details saved!");
        router.push('/signup/student/step-3');
        setIsProcessing(false);
    };

    return (
        <OnboardingStepLayout
            title="Your Basic Information"
            description="Let's get your name and email."
            step={2}
            totalSteps={3}
            onBack={() => router.push('/signup/student')}
        >
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Enter your full name" disabled={isProcessing}/>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your.email@example.com" disabled={isProcessing}/>
                </div>
                <Button onClick={handleNext} disabled={isProcessing} className="w-full">
                    {isProcessing ? 'Saving...' : 'Next'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
