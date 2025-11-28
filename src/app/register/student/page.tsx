
'use client';
import { Suspense, useState, useEffect, useRef } from 'react';
import { MultiStepFormProvider, useMultiStepForm } from '@/components/auth/MultiStepFormContext';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Loader2, Phone } from 'lucide-react';
import { useAuth, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { toast } from 'sonner';
import OtpInput from 'react-otp-input';
import { doc, serverTimestamp } from 'firebase/firestore';

declare global {
  interface Window {
    confirmationResult?: ConfirmationResult;
  }
}

const Step1 = () => {
  const { formData, setFormData, nextStep } = useMultiStepForm();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.rollNo) {
      toast.error('Please fill in all fields.');
      return;
    }
    nextStep();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Full Name</Label>
        <Input id="name" value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g., Jane Doe" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="rollNo">Roll Number</Label>
        <Input id="rollNo" value={formData.rollNo || ''} onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })} placeholder="e.g., 21CS001" />
      </div>
      <Button type="submit" className="w-full">Continue</Button>
    </form>
  );
};

const Step2 = () => {
  const { formData, setFormData, prevStep } = useMultiStepForm();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (!auth || showOtp || recaptchaVerifierRef.current) return;
    
    const recaptchaContainer = document.getElementById('recaptcha-container');
    if (recaptchaContainer) {
        recaptchaContainer.innerHTML = '';
        
        recaptchaVerifierRef.current = new RecaptchaVerifier(auth, recaptchaContainer, {
            'size': 'normal',
            'callback': () => { /* reCAPTCHA solved */ },
            'expired-callback': () => {
                toast.error("reCAPTCHA expired. Please try again.");
            }
        });
        recaptchaVerifierRef.current.render();
    }

    return () => {
        if(recaptchaVerifierRef.current) {
            recaptchaVerifierRef.current.clear();
            recaptchaVerifierRef.current = null;
        }
    }
  }, [auth, showOtp]);

  const onSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !formData.phone || !auth || !recaptchaVerifierRef.current) return;
    setLoading(true);
    
    const appVerifier = recaptchaVerifierRef.current;
    const formattedPhoneNumber = `+${formData.phone}`;
    signInWithPhoneNumber(auth, formattedPhoneNumber, appVerifier)
      .then((confirmationResult) => {
        window.confirmationResult = confirmationResult;
        setShowOtp(true);
        toast.success('OTP sent successfully!');
      }).catch((error) => {
        console.error("SMS Error:", error);
        toast.error(error.message || 'Failed to send OTP.');
      }).finally(() => {
        setLoading(false);
      });
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || otp.length !== 6 || !firestore || !window.confirmationResult) return;
    setLoading(true);
    window.confirmationResult.confirm(otp)
      .then(async (result) => {
        const user = result.user;
        const userDocRef = doc(firestore, 'users', user.uid);
        const userData = {
          id: user.uid,
          name: formData.name,
          phone: formData.phone,
          role: 'student',
          rollNo: formData.rollNo,
          createdAt: serverTimestamp(),
        };
        await setDocumentNonBlocking(userDocRef, userData, { merge: true });
        toast.success('Student account created successfully!');
        router.push('/login');
      }).catch((error) => {
        console.error("OTP Error:", error);
        toast.error('Invalid OTP or failed to create account.');
      }).finally(() => {
        setLoading(false);
      });
  };

  return (
    <>
      {!showOtp ? (
        <form onSubmit={onSignInSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
             <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input id="phone" type="tel" placeholder="e.g., 919876543210" value={formData.phone || ''} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} required className="pl-10"/>
            </div>
          </div>
          <div id="recaptcha-container" className="flex justify-center"></div>
          <Button type="submit" className="w-full" disabled={loading || !formData.phone}>
            {loading ? <Loader2 className="animate-spin mr-2" /> : null} Send Verification Code
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-6 flex flex-col items-center">
            <p className="text-sm text-muted-foreground">Enter the 6-digit code sent to +{formData.phone}</p>
            <OtpInput
                value={otp}
                onChange={setOtp}
                numInputs={6}
                containerStyle="justify-center"
                renderInput={(props) => (
                    <input
                        {...props}
                        className="h-12 w-10 sm:w-12 text-lg border-2 border-input rounded-md text-center mx-1 focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                    />
                )}
            />
          <Button type="submit" className="w-full" disabled={loading || otp.length !== 6}>
             {loading ? <Loader2 className="animate-spin mr-2" /> : null} Verify & Create Account
          </Button>
        </form>
      )}
      <Button variant="ghost" onClick={prevStep} className="w-full mt-2" disabled={loading}>
        <ArrowLeft className="h-4 w-4 mr-2" /> Back
      </Button>
    </>
  );
};


const StudentRegistrationFlow = () => {
  const { currentStep } = useMultiStepForm();
  
  return (
     <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md animate-fadeIn">
        <CardHeader>
          <CardTitle>Student Registration</CardTitle>
          <CardDescription>Step {currentStep} of 2: {currentStep === 1 ? 'Your Details' : 'Verify Your Phone'}</CardDescription>
        </CardHeader>
        <CardContent>
          {currentStep === 1 && <Step1 />}
          {currentStep === 2 && <Step2 />}
        </CardContent>
      </Card>
    </main>
  );
};

export default function StudentRegistrationPage() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><Loader2 className="animate-spin"/></div>}>
            <MultiStepFormProvider>
                <StudentRegistrationFlow />
            </MultiStepFormProvider>
        </Suspense>
    )
}
