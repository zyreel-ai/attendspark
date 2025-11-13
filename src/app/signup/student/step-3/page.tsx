'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStudentOnboarding } from '@/context/StudentOnboardingContext';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export default function PersonalDetailsPage() {
    const router = useRouter();
    const { formData, updateFormData } = useStudentOnboarding();

    const [dateOfBirth, setDateOfBirth] = useState(formData.dateOfBirth || '');
    const [gender, setGender] = useState(formData.gender || '');
    const [address, setAddress] = useState(formData.address || '');

    useEffect(() => {
        if (!formData.uid) {
            toast.error("Account details are missing. Please start over.");
            router.push('/signup/student');
        }
    }, [formData.uid, router]);

    const handleNext = () => {
        if (!dateOfBirth || !gender || !address) {
            toast.error("Please fill in all fields.");
            return;
        }

        updateFormData({
            dateOfBirth,
            gender,
            address,
        });
        
        router.push('/signup/student/step-4');
    };

    return (
        <OnboardingStepLayout
            title="Personal Information"
            description="Tell us more about yourself to personalize your experience."
            step={3}
            totalSteps={4}
            onBack={() => {
                // Clear this step's data before going back
                updateFormData({ dateOfBirth: undefined, gender: undefined, address: undefined });
                router.push('/signup/student/step-2')
            }}
        >
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="dob">Date of Birth</Label>
                        <Input id="dob" type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="gender">Gender</Label>
                        <Select onValueChange={(value: 'Male' | 'Female' | 'Other') => setGender(value)} value={gender}>
                            <SelectTrigger id="gender">
                                <SelectValue placeholder="Select Gender" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Male">Male</SelectItem>
                                <SelectItem value="Female">Female</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                        id="address"
                        value={address}
                        onChange={e => setAddress(e.target.value)}
                        placeholder="Karimnagar, Telangana"
                    />
                </div>
                <Button onClick={handleNext} className="w-full">
                    Next
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
