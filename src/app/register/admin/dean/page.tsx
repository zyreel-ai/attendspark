
'use client';
import { Suspense, useState, useRef, useEffect, useCallback } from 'react';
import { MultiStepFormProvider, useMultiStepForm } from '@/components/auth/MultiStepFormContext';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Loader2, Phone } from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithPhoneNumber, ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import { toast } from 'sonner';
import OtpInput from 'react-otp-input';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

declare global {
    interface Window {
        recaptchaVerifier?: RecaptchaVerifier;
    }
}

const departments = [
    "Dean Academics",
    "Computer Science & Engineering",
    "Electronics & Communication Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Electrical & Electronics Engineering",
    "Information Technology",
    "Business Administration",
];

const Step1 = () => {
  const { formData, setFormData, nextStep } = useMultiStepForm();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.department) {
      toast.error('Please fill in all required fields.');
      return;
    }
    nextStep();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <Input id="role" value="Dean" disabled />
      </div>
      <div className="space-y-2">
        <Label htmlFor="name">Full Name *</Label>
        <Input id="name" value={formData.name || ''} onChange={(e) => setFormData({ name: e.target.value })} placeholder="e.g., Dr. Jane Smith" />
      </div>
       <div className="space-y-2">
        <Label htmlFor="email">Official Email Address *</Label>
        <Input id="email" type="email" value={formData.email || ''} onChange={(e) => setFormData({ email: e.target.value })} placeholder="e.g., dean.academics@institution.edu" />
      </div>
        <div className="space-y-2">
            <Label htmlFor="department">Department / Role *</Label>
            <Select value={formData.department} onValueChange={(value) => setFormData({ department: value })}>
                <SelectTrigger><SelectValue placeholder="Select role or department" /></SelectTrigger>
                <SelectContent>
                    {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
            </Select>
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

  const confirmationResultRef = useRef<ConfirmationResult | null>(null);
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);

  const setupRecaptcha = useCallback(() => {
    if (!auth || !recaptchaContainerRef.current) return null;
    
    window.recaptchaVerifier?.clear();

    const verifier = new RecaptchaVerifier(auth, recaptchaContainerRef.current, { 'size': 'invisible' });
    window.recaptchaVerifier = verifier;
    return verifier;
  }, [auth]);

  useEffect(() => {
    if (auth && !window.recaptchaVerifier) {
      setupRecaptcha();
    }
  }, [auth, setupRecaptcha]);

  const onSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !formData.phone || !auth) return;
    setLoading(true);
    
    const appVerifier = window.recaptchaVerifier || setupRecaptcha();
    if (!appVerifier) {
        toast.error("reCAPTCHA not initialized. Please refresh.");
        setLoading(false);
        return;
    }

    const formattedPhoneNumber = `+91${formData.phone}`;
    signInWithPhoneNumber(auth, formattedPhoneNumber, appVerifier)
      .then((confirmationResult) => {
        confirmationResultRef.current = confirmationResult;
        setShowOtp(true);
        toast.success('OTP sent successfully!');
      }).catch((error) => {
        console.error("SMS Error:", error);
        toast.error(error.message || 'Failed to send OTP.');
        setupRecaptcha();
      }).finally(() => {
        setLoading(false);
      });
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || otp.length !== 6 || !firestore || !confirmationResultRef.current) return;
    setLoading(true);
    confirmationResultRef.current.confirm(otp)
      .then(async (result) => {
        const user = result.user;
        
        const batch = writeBatch(firestore);
        
        const userDocRef = doc(firestore, 'users', user.uid);
        const userData = {
          id: user.uid,
          name: formData.name,
          phone: `+91${formData.phone}`,
          email: formData.email,
          role: 'admin',
          designation: 'Dean',
          department: formData.department,
          createdAt: serverTimestamp(),
        };
        batch.set(userDocRef, userData, {merge: true});

        const publicProfileRef = doc(firestore, 'public_profiles', user.uid);
        const publicProfileData = {
          name: formData.name,
          role: 'admin',
          designation: 'Dean',
          department: formData.department,
        };
        batch.set(publicProfileRef, publicProfileData, { merge: true });
        
        const userRolesRef = doc(firestore, 'userRoles', user.uid);
        batch.set(userRolesRef, { role: 'admin', designation: 'Dean', department: formData.department });

        await batch.commit();

        toast.success('Dean account created! Please log in.');
        router.push('/login');
      }).catch((error) => {
        console.error("OTP Error:", error);
        if (error.code === 'auth/code-expired') {
            toast.error('The verification code has expired. Please request a new one.', {
                description: 'For security, codes are only valid for a few minutes.'
            });
            setShowOtp(false);
            setOtp('');
            setupRecaptcha();
        } else {
            toast.error('Invalid OTP or failed to create account.');
        }
      }).finally(() => {
        setLoading(false);
      });
  };

  return (
    <>
      <div id="recaptcha-container" ref={recaptchaContainerRef}></div>
      {!showOtp ? (
        <form onSubmit={onSignInSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <div className="relative flex items-center">
                <div className="absolute left-3 flex items-center pointer-events-none">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="ml-2 text-sm text-muted-foreground">+91</span>
                </div>
                <Input
                    id="phone"
                    type="tel"
                    placeholder="9876543210"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ phone: e.target.value.replace(/\D/g, '') })}
                    required
                    maxLength={10}
                    className="pl-16"
                />
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={loading || !formData.phone || formData.phone.length !== 10}>
            {loading ? <Loader2 className="animate-spin mr-2" /> : null}
            Send Verification Code
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-6 flex flex-col items-center">
            <p className="text-sm text-muted-foreground">Enter the 6-digit code sent to +91{formData.phone}</p>
            <OtpInput
                value={otp}
                onChange={setOtp}
                numInputs={6}
                containerStyle="justify-center gap-1 sm:gap-2"
                renderInput={(props) => (
                    <input {...props} style={{ width: 'clamp(2.5rem, 10vw, 3.5rem)'}} className="h-14 sm:h-16 text-xl font-semibold border-2 border-input rounded-md text-center focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
                )}
            />
          <Button type="submit" className="w-full" disabled={loading || otp.length !== 6}>
             {loading ? <Loader2 className="animate-spin mr-2" /> : null}
            Verify & Create Account
          </Button>
        </form>
      )}
      <Button variant="ghost" onClick={prevStep} className="w-full mt-2" disabled={loading}>
        <ArrowLeft className="h-4 w-4 mr-2" /> Back
      </Button>
    </>
  );
};


const RegistrationFlow = () => {
  const { currentStep } = useMultiStepForm();
  
  return (
     <main className="flex min-h-screen w-full flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md animate-fadeIn">
        <CardHeader>
          <CardTitle>Dean Registration</CardTitle>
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

export default function DeanRegistrationPage() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><Loader2 className="animate-spin"/></div>}>
            <MultiStepFormProvider>
                <RegistrationFlow />
            </MultiStepFormProvider>
        </Suspense>
    )
}
