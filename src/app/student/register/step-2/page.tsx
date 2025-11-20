
'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StudentRegisterStep2Page() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState(Array(6).fill(''));
  const [isLoading, setIsLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(30);
  const router = useRouter();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendTimer > 0) {
      timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendTimer]);

  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const { value } = e.target;
    if (/[^0-9]/.test(value)) return; // Only allow digits

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
    }
  }

  const handleResend = () => {
    if (resendTimer === 0) {
      toast.success("A new verification code has been sent.");
      setResendTimer(30);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    toast.info("Verification is for demonstration. Redirecting...");
    
    setTimeout(() => {
      router.push('/student/register/step-3');
      setIsLoading(false);
    }, 1500);
  };

  return (
    <Card className="w-full animate-slideUpAndFade z-10 bg-card/90 backdrop-blur-sm shadow-md">
      <form onSubmit={handleVerify}>
        <CardHeader className="text-center p-6">
          <CardTitle className="text-2xl pt-2">Verify Your Account</CardTitle>
          <CardDescription>Step 2/3: Phone & Email Verification</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+1 (555) 123-4567"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label>Enter 6-Digit Verification Code</Label>
            <div className="flex justify-between gap-2">
              {otp.map((digit, index) => (
                <Input
                  key={index}
                  ref={el => inputRefs.current[index] = el}
                  type="tel"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(e, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  className="w-12 h-12 text-center text-xl"
                  required
                  disabled={isLoading}
                />
              ))}
            </div>
            <div className="text-center text-sm pt-2">
              <button 
                type="button" 
                onClick={handleResend} 
                disabled={resendTimer > 0} 
                className={cn("text-primary disabled:text-muted-foreground", resendTimer > 0 ? "cursor-not-allowed" : "hover:underline")}
              >
                Resend Code {resendTimer > 0 && `in ${resendTimer}s`}
              </button>
            </div>
          </div>
          
           <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" value="m@example.com" disabled />
          </div>

        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isLoading || otp.join('').length !== 6}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Verify & Continue'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
