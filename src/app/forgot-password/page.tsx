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
import Header from '@/components/Header';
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
     <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex flex-1 flex-col items-center justify-center p-4">
        <Card className="w-full max-w-sm animate-slideUpAndFade shadow-lg bg-card/60 backdrop-blur-lg">
          <CardHeader className="text-center">
            <h1 className="text-3xl font-bold text-primary">AttendSpark</h1>
            <CardTitle className="text-2xl pt-2">Forgot Password</CardTitle>
            <CardDescription>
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
          <div className="mb-4 text-center text-sm">
            Remembered your password?{' '}
            <Link href="/login" className="underline">
              Sign in
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
