
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useAuth, useUser } from '@/firebase';
import { PhoneAuthProvider, signInWithCredential } from 'firebase/auth';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { doc, serverTimestamp, writeBatch, getDoc } from 'firebase/firestore';

export default function VerifyOtpPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();
    const { refreshUser } = useUser();
    
    const [otp, setOtp] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [verificationId, setVerificationId] = useState<string | null>(null);

    useEffect(() => {
        const storedVerificationId = window.sessionStorage.getItem('firebaseVerificationId');
        if (storedVerificationId) {
            setVerificationId(storedVerificationId);
        } else {
            toast.error("No verification session found. Please start again.");
            router.push('/login');
        }
    }, [router]);


    const handleVerify = async () => {
        if (!verificationId || !auth || !firestore) {
            toast.error("Verification session expired. Please try again.");
            return;
        }
        if (otp.length !== 6) {
            toast.error("Please enter a valid 6-digit OTP.");
            return;
        }

        setIsVerifying(true);
        try {
            const credential = PhoneAuthProvider.credential(verificationId, otp);
            const userCredential = await signInWithCredential(auth, credential);
            const user = userCredential.user;

            const storedSignupData = window.sessionStorage.getItem('pendingSignupData');
            
            if (storedSignupData) {
                // This is a new user sign-up
                const signupData = JSON.parse(storedSignupData);
                
                // IMPORTANT: In a real production app, a backend function (e.g., Cloud Function)
                // should be triggered on user creation to set custom claims.
                // Since we don't have a backend, the roles will rely on the Firestore document,
                // and the security rules are written to accommodate this for the demo.
                // The `setCustomUserClaims` logic shown in comments would live in that backend function.
                
                const batch = writeBatch(firestore);

                // 1. Main user record in 'users' collection
                const userDocRef = doc(firestore, 'users', user.uid);
                const userData: Record<string, any> = {
                    id: user.uid,
                    name: signupData.name,
                    email: null, // email is not collected in this flow
                    role: signupData.role,
                    phoneNumber: signupData.phoneNumber,
                    createdAt: serverTimestamp(),
                };
                 if (signupData.role === 'student') userData.studentId = signupData.studentId;
                 if (signupData.role === 'faculty') userData.facultyId = signupData.facultyId;
                 if (signupData.role === 'admin') userData.adminId = signupData.adminId;

                batch.set(userDocRef, userData);

                // 2. Role-specific record in 'students', 'faculty', or 'admins' collection
                const roleCollection = `${signupData.role}s`;
                const roleDocRef = doc(firestore, roleCollection, user.uid);
                const roleData: Record<string, any> = {
                    uid: user.uid,
                    fullName: signupData.name,
                    phoneNumber: signupData.phoneNumber,
                    createdAt: serverTimestamp(),
                    isPhoneVerified: true
                };
                if (signupData.role === 'student') roleData.studentID = signupData.studentId;
                if (signupData.role === 'faculty') roleData.facultyID = signupData.facultyId;
                if (signupData.role === 'admin') roleData.adminID = signupData.adminId;

                batch.set(roleDocRef, roleData);
                
                await batch.commit();

                toast.success("Account created successfully! Welcome.");
                window.sessionStorage.removeItem('pendingSignupData');

            } else {
                toast.success("Login successful! Welcome back.");
            }
            
            // Manually refresh the user to fetch the new token with claims (if they were set by a backend)
            // and to get the latest user profile data.
            await refreshUser();
            
            window.sessionStorage.removeItem('firebaseVerificationId');

            // Determine role from Firestore as a fallback for the demo, since we can't set claims.
            const userDocSnap = await getDoc(doc(firestore, 'users', user.uid));
            const finalRole = userDocSnap.exists() ? userDocSnap.data().role : 'student';

            router.push(`/${finalRole}/dashboard`);

        } catch (error: any) {
             toast.error(error.message || "Invalid OTP or failed to verify.");
             setIsVerifying(false);
        }
    };


    return (
        <OnboardingStepLayout
            title="Verify Your Number"
            description="Enter the 6-digit OTP sent to your mobile number."
            step={2}
            totalSteps={2}
            onBack={() => router.back()}
        >
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="otp">Enter OTP</Label>
                    <Input
                        id="otp"
                        type="text"
                        placeholder="_ _ _ _ _ _"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        disabled={isVerifying}
                        className="text-center tracking-[0.5em]"
                        autoComplete="one-time-code"
                        onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                    />
                </div>
                <Button onClick={handleVerify} disabled={isVerifying || otp.length !== 6} className="w-full">
                    {isVerifying ? 'Verifying...' : 'Verify & Continue'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
