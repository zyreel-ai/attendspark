'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { useAdminOnboarding } from '@/context/AdminOnboardingContext';
import { createUserWithEmailAndPassword, updateProfile, linkWithCredential, EmailAuthProvider } from 'firebase/auth';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff } from 'lucide-react';

export default function AccountDetailsPage() {
    const router = useRouter();
    const auth = useAuth();
    const { formData, updateFormData } = useAdminOnboarding();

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
            router.push('/signup/admin');
        }
    }, [formData.isPhoneVerified, router]);

    const handleNext = async () => {
        if (!fullName || !email || !password || !confirmPassword) {
            toast.error("Please fill in all fields.");
            return;
        }
        if (password.length < 6) {
            toast.error("Password must be at least 6 characters long.");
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
            const currentUser = auth.currentUser;
            if (!currentUser || currentUser.phoneNumber !== formData.phoneNumber) {
                throw new Error("Phone authentication session is invalid. Please start over.");
            }
            
            // This links the email/password to the existing phone auth user
            const credential = EmailAuthProvider.credential(email, password);
            await linkWithCredential(currentUser, credential);
            
            // Update the user's profile display name
            await updateProfile(currentUser, { displayName: fullName });

            updateFormData({
                uid: currentUser.uid,
                fullName,
                email,
                password, // For final creation step
            });
            
            toast.success("Account details saved!");
            router.push('/signup/admin/step-3');

        } catch (error: any) {
            console.error("Error creating account:", error);
            if (error.code === 'auth/email-already-in-use') {
                toast.error("This email is already in use by another account.");
            } else if (error.code === 'auth/weak-password') {
                toast.error("Password is too weak. Must be at least 6 characters.");
            } else if(error.code === 'auth/credential-already-in-use') {
                toast.error("This phone number is already linked to another account.");
                 setTimeout(() => router.push('/login'), 2000);
            }
            else {
                toast.error(error.message || "Failed to create account.");
                // If linking fails, the user might be in a weird state. Guide them back to start.
                await auth.signOut().catch(); // Try to sign out
                router.push('/signup/admin');
            }
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <OnboardingStepLayout
            title="Create Your Admin Account"
            description="Set up your secure login credentials."
            step={2}
            totalSteps={4}
            onBack={() => router.push('/signup/admin')}
        >
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Priya Reddy" disabled={isProcessing}/>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@attendspark.com" disabled={isProcessing} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                        <Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" disabled={isProcessing}/>
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground transition-opacity">
                            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Re-enter Password</Label>
                    <div className="relative">
                        <Input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••" disabled={isProcessing}/>
                        <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground transition-opacity">
                            {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                    </div>
                </div>
                <Button onClick={handleNext} disabled={isProcessing} className="w-full">
                    {isProcessing ? 'Saving...' : 'Next'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
