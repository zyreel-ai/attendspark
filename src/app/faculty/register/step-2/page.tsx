
'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';

// Extend window type to include recaptchaVerifier
declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
    confirmationResult?: ConfirmationResult;
  }
}

export default function FacultyRegisterStep2Page() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(Array(6).fill(''));
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const router = useRouter();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const auth = useAuth();
  
  useEffect(() => {
    const savedData = localStorage.getItem('facultyRegistrationData');
    if (savedData) {
      const { email: savedEmail, phone: savedPhone } = JSON.parse(savedData);
      if (savedEmail) setEmail(savedEmail);
      if (savedPhone) setPhoneNumber(savedPhone);
    } else {
      toast.error("Registration data not found. Please start over.");
      router.push('/faculty/register');
    }
  }, [router]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendTimer > 0) {
      timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendTimer]);

  const setupRecaptcha = () => {
    if (!auth) return null;
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
        'callback': (response: any) => {
          // reCAPTCHA solved, allow signInWithPhoneNumber.
        }
      });
    }
    return window.recaptchaVerifier;
  };

  const handleSendCode = async () => {
    if (!phoneNumber) {
        toast.error("Please enter a valid phone number.");
        return;
    }
    if (!auth) {
        toast.error("Authentication service not ready. Please try again.");
        return;
    }

    setIsSendingCode(true);
    toast.info("Sending verification code...");
    
    // Ensure phone number is in E.164 format for Firebase
    const formattedPhoneNumber = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;

    try {
        const appVerifier = setupRecaptcha();
        if (!appVerifier) throw new Error("Could not set up reCAPTCHA.");
        
        const confirmationResult = await signInWithPhoneNumber(auth, formattedPhoneNumber, appVerifier);
        window.confirmationResult = confirmationResult;

        toast.success("A verification code has been sent to your phone.");
        setCodeSent(true);
        setResendTimer(60);
        inputRefs.current[0]?.focus();
    } catch (error: any) {
        console.error("Error sending OTP:", error);
        toast.error("Failed to send code", {
            description: error.code === 'auth/invalid-phone-number'
                ? 'Invalid format. Please use the E.164 format (e.g., +15551234567).'
                : error.message || "Please check the phone number and try again."
        });
        // Reset reCAPTCHA to allow retries
        if (window.recaptchaVerifier) {
            window.recaptchaVerifier.clear();
            window.recaptchaVerifier = undefined;
        }
    } finally {
        setIsSendingCode(false);
    }
  };

  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const { value } = e.target;
    if (/[^0-9]/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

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
    const code = otp.join('');

    if (!window.confirmationResult) {
        toast.error("Verification process not started. Please request a new code.");
        setIsLoading(false);
        return;
    }

    try {
        await window.confirmationResult.confirm(code);
        toast.success("Phone number verified successfully!");
        
        // Persist the verified phone number before moving to the next step
        const savedData = JSON.parse(localStorage.getItem('facultyRegistrationData') || '{}');
        savedData.phoneNumber = phoneNumber;
        localStorage.setItem('facultyRegistrationData', JSON.stringify(savedData));

        router.push('/faculty/register/step-3');
    } catch (error: any) {
        console.error("OTP Verification Error:", error);
        toast.error("Verification Failed", {
            description: error.code === 'auth/invalid-verification-code' 
                ? 'The code you entered is invalid. Please try again.'
                : 'An unexpected error occurred during verification.',
        });
        setIsLoading(false);
    }
  };

  return (
    <>
      <div id="recaptcha-container"></div>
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
    </>
  );
}
