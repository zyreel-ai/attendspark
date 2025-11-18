
'use client';
import OnboardingStepLayout from '@/components/student/OnboardingStepLayout';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useState } from 'react';
import { useAuth } from '@/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';

export default function LoginPage() {
    const router = useRouter();
    const auth = useAuth();
    
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleLogin = async () => {
        if (!auth) {
            toast.error("Authentication service not ready. Please try again.");
            return;
        }
        if (!email || !password) {
            toast.error("Please enter both email and password.");
            return;
        }

        setIsLoading(true);
        
        try {
            await signInWithEmailAndPassword(auth, email, password);
            // The onAuthStateChanged listener in FirebaseClientProvider will handle redirection
            toast.success("Login successful! Redirecting...");
        } catch (error: any) {
            console.error("Error signing in:", error);
            if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                 toast.error("Invalid email or password. Please try again.");
            } else {
                toast.error(error.message || "Failed to sign in. Please try again.");
            }
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <OnboardingStepLayout
            title="Sign In"
            description="Enter your email and password to access your account."
            step={1}
            totalSteps={1}
        >
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        placeholder="m@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={isLoading}
                    />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading}
                    />
                </div>
                <Button onClick={handleLogin} disabled={isLoading} className="w-full">
                    {isLoading ? 'Signing In...' : 'Sign In'}
                </Button>
                
                 <div className="mt-4 text-center text-sm text-muted-foreground">
                    Don't have an account?{' '}
                    <Link href="/signup" className="underline text-primary/90 hover:text-primary">
                        Create an account
                    </Link>
                </div>
                 <div className="mt-2 text-center text-sm text-muted-foreground">
                    <Link href="/forgot-password" className="underline text-primary/90 hover:text-primary">
                        Forgot Password?
                    </Link>
                </div>
            </div>
        </OnboardingStepLayout>
    );
}
