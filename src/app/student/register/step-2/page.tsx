
'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

export default function StudentRegisterStep2Page() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(Array(6).fill(''));
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const router = useRouter();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  
  useEffect(() => {
    const savedData = localStorage.getItem('studentRegistrationData');
    if (savedData) {
      const { email: savedEmail } = JSON.parse(savedData);
      if (savedEmail) {
        setEmail(savedEmail);
      }
    } else {
      // If no data, user shouldn't be here.
      toast.error("Registration data not found. Please start over.");
      router.push('/student/register');
    }
  }, [router]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendTimer > 0) {
      timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendTimer]);

  const handleSendCode = () => {
    if (!phoneNumber) {
        toast.error("Please enter a phone number.");
        return;
    }
    setIsSendingCode(true);
    // Simulate API call
    setTimeout(() => {
        toast.success("A verification code has been sent to your phone.");
        setCodeSent(true);
        setResendTimer(30);
        setIsSendingCode(false);
        // Focus the first OTP input
        inputRefs.current[0]?.focus();
    }, 1000);
  };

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

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    toast.info("Verification is for demonstration. Redirecting...");
    
    // Save phone number to localStorage
    const savedData = JSON.parse(localStorage.getItem('studentRegistrationData') || '{}');
    savedData.phoneNumber = phoneNumber;
    localStorage.setItem('studentRegistrationData', JSON.stringify(savedData));

    setTimeout(() => {
      router.push('/student/register/step-3');
      setIsLoading(false);
    }, 1500);
  };

  return (
    <form onSubmit={handleVerify}>
      <CardContent className="grid gap-4 p-6 pt-0">
        
        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number</Label>
          <div className="flex gap-2">
              <Input
              id="phone"
              type="tel"
              placeholder="+1 (555) 123-4567"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              disabled={isLoading || codeSent}
              />
              <Button 
                  type="button" 
                  onClick={handleSendCode} 
                  disabled={isSendingCode || resendTimer > 0 || !phoneNumber}
                  className="shrink-0"
              >
                  {isSendingCode ? <Loader2 className="h-4 w-4 animate-spin" /> : (resendTimer > 0 ? `Resend in ${resendTimer}s` : "Send Code")}
              </Button>
          </div>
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
                disabled={isLoading || !codeSent}
              />
            ))}
          </div>
        </div>
        
         <div className="space-y-2">
          <Label htmlFor="email">Email Address</Label>
          <Input id="email" value={email} disabled />
        </div>

      </CardContent>
      <CardFooter className="flex flex-col gap-4 p-6 pt-0">
        <Button type="submit" className="w-full" disabled={isLoading || otp.join('').length !== 6}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Verify & Continue'}
        </Button>
      </CardFooter>
    </form>
  );
}
