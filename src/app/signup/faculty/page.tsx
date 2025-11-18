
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

export default function FacultySignupPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const auth = useAuth();

    const [name, setName] = useState('');
    const [facultyId, setFacultyId] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    
    const [isCreatingAccount, setIsCreatingAccount] = useState(false);

    const handleSignup = async () => {
        if (!auth || !firestore) {
            toast.error("Authentication service not ready.");
            return;
        }
        if (!name || !facultyId || !email || !password) {
            toast.error("Please fill in all fields.");
            return;
        }
        if (password.length < 6) {
            toast.error("Password must be at least 6 characters long.");
            return;
        }

        setIsCreatingAccount(true);
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            await updateProfile(user, { displayName: name });
            
            const batch = writeBatch(firestore);

            const userDocRef = doc(firestore, 'users', user.uid);
            const userData = {
                id: user.uid,
                name: name,
                email: email,
                role: 'faculty',
                facultyId: facultyId,
                createdAt: serverTimestamp(),
            };
            batch.set(userDocRef, userData);

            const roleDocRef = doc(firestore, 'faculty', user.uid);
            const roleData = {
                uid: user.uid,
                fullName: name,
                email: email,
                facultyID: facultyId,
                createdAt: serverTimestamp(),
            };
            batch.set(roleDocRef, roleData);
            
            await batch.commit();

            toast.success("Account created! Redirecting to dashboard...");
            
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
            title="Faculty Sign-Up"
            description="Create your faculty account to manage classes."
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
                    <Label htmlFor="facultyId">Faculty ID</Label>
                    <Input id="facultyId" value={facultyId} onChange={e => setFacultyId(e.target.value)} placeholder="Your official faculty ID" disabled={isCreatingAccount} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your.email@university.edu" disabled={isCreatingAccount} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimum 6 characters" disabled={isCreatingAccount} />
                </div>
                <Button onClick={handleSignup} disabled={isCreatingAccount || !name || !facultyId || !email || !password} className="w-full">
                   {isCreatingAccount ? 'Creating Account...' : 'Create Account'}
                </Button>
            </div>
        </OnboardingStepLayout>
    );
}
