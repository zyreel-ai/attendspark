'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { useStudentOnboarding } from '@/context/StudentOnboardingContext';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff } from 'lucide-react';

export default function AccountDetailsPage() {
    const router = useRouter();
    const auth = useAuth();
    const { formData, updateFormData } = useStudentOnboarding();

    const [fullName, setFullName] = useState(formData.fullName || '');
    const [email, setEmail] = useState(formData.email || '');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        // Redirect if phone isn't verified
        if (!formData.isPhoneVerified) {
            toast.error("Please verify your phone number first.");
            router.push('/signup/student');
        }
    }, [formData.isPhoneVerified, router]);

    const handleNext = async () => {
        if (!fullName || !email || !password || !confirmPassword) {
            toast.error("Please fill in all fields.");
            return;
        }
        if (password !== confirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }
        if (!auth) {
            toast.error("Authentication service not available.");
            return;
        }

        setIsProcessing(true);
        try {
            // Check if there's a currently signed-in user from phone auth
            const currentUser = auth.currentUser;
            if (!currentUser || currentUser.phoneNumber !== formData.phoneNumber) {
                throw new Error("Phone authentication session is invalid. Please start over.");
            }

            // We can't directly link email/password to a phone auth user in one step client-side
            // The flow is:
            // 1. Sign out the anonymous phone user.
            // 2. Create a new user with email and password.
            // 3. Manually merge the data.
            await auth.signOut();
            
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const newUser = userCredential.user;

            await updateProfile(newUser, { displayName: fullName });

            // Save details to context
            updateFormData({
                uid: newUser.uid,
                fullName,
                email,
                password, // Note: storing password in context is not ideal, but okay for this short-lived flow
            });
            
            toast.success("Account created successfully!");
            router.push('/signup/student/step-3');

        } catch (error: any) {
            console.error("Error creating account:", error);
            if (error.code === 'auth/email-already-in-use') {
                toast.error("This email is already in use by another account.");
            } else if (error.code === 'auth/weak-password') {
                toast.error("Password is too weak. Must be at least 6 characters.");
            } else {
                toast.error(error.message || "Failed to create account.");
            }
             // If creation fails, we should guide user back to start to re-verify phone
             setTimeout(() => router.push('/signup/student'), 3000);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <OnboardingStepLayout
            title="Create Your Account"
            description="Set up your login details for secure access."
            step={2}
            totalSteps={4}
        >
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Anjan Kumar" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="anjan.kumar@college.edu" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                        <Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground">
                            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Re-enter Password</Label>
                    <div className="relative">
                        <Input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••" />
                        <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground">
                            {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                    </div>
                </div>
                <Button onClick={handleNext} disabled={isProcessing} className="w-full">
                    {isProcessing ? 'Creating Account...' : 'Next'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
