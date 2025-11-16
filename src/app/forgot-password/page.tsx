'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useState } from 'react';
import { toast } from 'sonner';

export default function ForgotPasswordPage() {
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleResetPassword = () => {
    if (!email) {
      toast.error("Please enter your email address.");
      return;
    }
    if (!auth) return;

    setIsProcessing(true);
    sendPasswordResetEmail(auth, email)
        .then(() => {
            setEmailSent(true);
            toast.success("Password reset email sent!");
        })
        .catch((error) => {
            console.error("Error sending password reset email:", error);
            toast.error(error.message || "Failed to send reset email. Please check the email address.");
        })
        .finally(() => {
            setIsProcessing(false);
        });
  };
  
  return (
     <main className="flex min-h-screen w-full flex-col items-center justify-center bg-gray-900 text-white p-4 relative overflow-hidden">
        <div className="absolute inset-0 aurora-background"></div>
        <Card className="w-full max-w-sm animate-slideUpAndFade bg-gray-900/40 border-gray-700 backdrop-blur-lg z-10">
          <CardHeader className="text-center">
            <CardTitle className="text-xl pt-2">Forgot Password</CardTitle>
            <CardDescription className="text-gray-300">
                {emailSent 
                    ? "Check your inbox for a password reset link." 
                    : "Enter your email to receive a password reset link."
                }
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {!emailSent ? (
                <>
                <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                    id="email"
                    type="email"
                    placeholder="m@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isProcessing}
                    className="bg-gray-900/80 border-gray-600 focus:ring-primary"
                />
                </div>
                <Button className="w-full" onClick={handleResetPassword} disabled={isProcessing}>
                {isProcessing ? 'Sending...' : 'Send Reset Link'}
                </Button>
                </>
            ) : (
                <div className="text-center">
                    <p>You can now close this window.</p>
                </div>
            )}
          </CardContent>
          <div className="mb-4 text-center text-sm text-gray-400">
            Remembered your password?{' '}
            <Link href="/login" className="underline text-primary/90 hover:text-primary">
              Sign in
            </Link>
          </div>
        </Card>
      </main>
  );
}
