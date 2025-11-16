'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { confirmPasswordReset } from 'firebase/auth';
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
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Eye, EyeOff } from 'lucide-react';
import LoadingSpinner from '@/components/LoadingSpinner';


function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [oobCode, setOobCode] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const code = searchParams.get('oobCode');
    if (!code) {
        toast.error("Invalid password reset link.");
        router.push('/login');
    } else {
        setOobCode(code);
    }
    setIsLoading(false);
  }, [searchParams, router]);

  const handleResetPassword = () => {
    setError('');
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!password) {
        setError("Password cannot be empty.");
        return;
    }
    if (!oobCode || !auth) {
      setError("An unexpected error occurred. Please try again.");
      return;
    }

    setIsProcessing(true);
    confirmPasswordReset(auth, oobCode, password)
      .then(() => {
        toast.success("Your password has been successfully reset!");
        router.push('/login');
      })
      .catch((error) => {
        console.error("Error resetting password:", error);
        setError(error.message || "Failed to reset password. The link may have expired.");
        setIsProcessing(false);
      });
  };

  if (isLoading || !oobCode) {
    return (
        <main className="flex min-h-screen items-center justify-center bg-gray-900 text-white">
            <div className="flex flex-col items-center gap-4">
                <LoadingSpinner />
                <p>Verifying Link...</p>
            </div>
        </main>
    )
  }

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-gray-900 text-white p-4 relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <Card className="w-full max-w-sm animate-slideUpAndFade bg-gray-900/40 border-gray-700 backdrop-blur-lg z-10">
        <CardHeader className="text-center">
          <CardTitle className="text-xl pt-2">Reset Your Password</CardTitle>
          <CardDescription className="text-gray-300">
            Enter a new password for your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
              <Label htmlFor="password">New Password</Label>
              <div className="relative">
                <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isProcessing}
                    className="pr-10 bg-gray-900/80 border-gray-600 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground transition-opacity"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
          </div>
          <div className="grid gap-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <div className="relative">
                <Input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isProcessing}
                    className="pr-10 bg-gray-900/80 border-gray-600 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground transition-opacity"
                >
                  {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button className="w-full" onClick={handleResetPassword} disabled={isProcessing}>
              {isProcessing ? 'Resetting...' : 'Reset Password'}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}


export default function ResetPasswordPage() {
    return (
        <Suspense fallback={
            <main className="flex min-h-screen items-center justify-center bg-gray-900 text-white">
                <div className="flex flex-col items-center gap-4">
                    <LoadingSpinner />
                    <p>Loading...</p>
                </div>
            </main>
        }>
            <ResetPasswordForm />
        </Suspense>
    )
}
