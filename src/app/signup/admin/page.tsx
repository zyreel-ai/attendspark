
'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useFirestore, useAuth } from '@/firebase';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function AdminSignupPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();

    const [name, setName] = useState('');
    const [adminId, setAdminId] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    
    const [isCreatingAccount, setIsCreatingAccount] = useState(false);

    const handleSignup = async () => {
        if (!auth || !firestore) {
            toast.error("Authentication service not ready.");
            return;
        }
        if (!name || !adminId || !email || !password) {
            toast.error("Please fill in all fields.");
            return;
        }
        if (password.length < 6) {
            toast.error("Password must be at least 6 characters long.");
            return;
        }

        setIsCreatingAccount(true);
        try {
            // 1. Create user in Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 2. Update Firebase Auth profile
            await updateProfile(user, { displayName: name });

            // 3. Create user documents in Firestore
            const batch = writeBatch(firestore);

            const userDocRef = doc(firestore, 'users', user.uid);
            const userData = {
                id: user.uid,
                name: name,
                email: email,
                role: 'admin',
                adminId: adminId,
                createdAt: serverTimestamp(),
            };
            batch.set(userDocRef, userData);

            const roleDocRef = doc(firestore, 'admins', user.uid);
            const roleData = {
                uid: user.uid,
                fullName: name,
                email: email,
                adminID: adminId,
                createdAt: serverTimestamp(),
            };
            batch.set(roleDocRef, roleData);
            
            await batch.commit();

            toast.success("Account created! Redirecting to dashboard...");
            // The onAuthStateChanged listener will redirect to the correct dashboard.
            // router.push('/admin/dashboard');

        } catch (error: any) {
            console.error("Error creating account:", error);
             if (error.code === 'auth/email-already-in-use') {
                toast.error("This email address is already in use.");
            } else {
                toast.error(error.message || "Failed to create account.");
            }
        } finally {
            setIsCreatingAccount(false);
        }
    };
    
    return (
        <OnboardingStepLayout
            title="Admin Sign-Up"
            description="Create your administrator account."
            step={2}
            totalSteps={2}
            onBack={() => router.push('/signup')}
        >
             <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" disabled={isCreatingAccount} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="adminId">Admin ID</Label>
                    <Input id="adminId" value={adminId} onChange={e => setAdminId(e.target.value)} placeholder="Your official admin ID" disabled={isCreatingAccount} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your.email@university.edu" disabled={isCreatingAccount} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimum 6 characters" disabled={isCreatingAccount} />
                </div>
                <Button onClick={handleSignup} disabled={isCreatingAccount || !name || !adminId || !email || !password} className="w-full">
                   {isCreatingAccount ? 'Creating Account...' : 'Create Account'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
