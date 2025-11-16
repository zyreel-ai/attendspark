'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { useAdminOnboarding } from '@/context/AdminOnboardingContext';
import { createUserWithEmailAndPassword, updateProfile, linkWithCredential, EmailAuthProvider, PhoneAuthProvider } from 'firebase/auth';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';

const PasswordRequirement = ({ label, met }: { label: string; met: boolean }) => (
    <div className={`flex items-center text-sm ${met ? 'text-green-600' : 'text-muted-foreground'}`}>
        {met ? <CheckCircle2 className="h-4 w-4 mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
        {label}
    </div>
);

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

    const [passwordRequirements, setPasswordRequirements] = useState({
        length: false,
        uppercase: false,
        lowercase: false,
        number: false,
        special: false,
    });

    useEffect(() => {
        // Redirect if phone isn't verified
        if (!formData.isPhoneVerified) {
            toast.error("Please verify your phone number first.");
            router.push('/signup/admin');
        }
    }, [formData.isPhoneVerified, router]);
    
    const validatePassword = (pass: string) => {
        setPasswordRequirements({
            length: pass.length >= 8,
            uppercase: /[A-Z]/.test(pass),
            lowercase: /[a-z]/.test(pass),
            number: /[0-9]/.test(pass),
            special: /[!@#$%^&*]/.test(pass),
        });
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newPassword = e.target.value;
        setPassword(newPassword);
        validatePassword(newPassword);
    }
    
    const areAllRequirementsMet = Object.values(passwordRequirements).every(Boolean);

    const handleNext = async () => {
        if (!fullName || !email || !password || !confirmPassword) {
            toast.error("Please fill in all fields.");
            return;
        }
        if (!areAllRequirementsMet) {
            toast.error("Password does not meet all requirements.");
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
            const tempUser = auth.currentUser;
            if (!tempUser || tempUser.phoneNumber !== formData.phoneNumber) {
                toast.error("Phone authentication session is invalid. Please start over.");
                await auth.signOut().catch();
                router.push('/signup/admin');
                return;
            }

            // This is the anonymous user created by phone auth
            const phoneCredential = PhoneAuthProvider.credential(tempUser.verificationId!, ""); // This is a placeholder
            
            // Create a new user with email and password
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const mainUser = userCredential.user;

            // Link the phone credential to the new main account
            await linkWithCredential(mainUser, phoneCredential);

            // Update the user's profile display name
            await updateProfile(mainUser, { displayName: fullName });

            updateFormData({
                uid: mainUser.uid,
                fullName,
                email,
            });
            
            toast.success("Account details saved!");
            router.push('/signup/admin/step-3');

        } catch (error: any) => {
            console.error("Error creating account:", error);
            if (error.code === 'auth/email-already-in-use') {
                toast.error("This email is already in use by another account.");
            } else if (error.code === 'auth/weak-password') {
                toast.error("Password is too weak. Please meet all requirements.");
            } else if(error.code === 'auth/credential-already-in-use') {
                toast.error("This phone number is already linked to another account.");
                 setTimeout(() => router.push('/login'), 2000);
            }
            else {
                toast.error(error.message || "Failed to create account.");
                await auth.signOut().catch(); 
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
                    <Input id="fullName" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Enter your full name" disabled={isProcessing}/>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your.email@example.com" disabled={isProcessing} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                        <Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={handlePasswordChange} placeholder="••••••••" disabled={isProcessing}/>
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground transition-opacity">
                            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                    </div>
                </div>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs mt-2 p-2 rounded-md bg-muted/50">
                    <PasswordRequirement label="At least 8 characters" met={passwordRequirements.length} />
                    <PasswordRequirement label="One uppercase letter" met={passwordRequirements.uppercase} />
                    <PasswordRequirement label="One lowercase letter" met={passwordRequirements.lowercase} />
                    <PasswordRequirement label="One number" met={passwordRequirements.number} />
                    <PasswordRequirement label="One special character" met={passwordRequirements.special} />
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
                <Button onClick={handleNext} disabled={isProcessing || !areAllRequirementsMet} className="w-full">
                    {isProcessing ? 'Saving...' : 'Next'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
