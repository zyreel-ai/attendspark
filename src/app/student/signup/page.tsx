'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { createUserProfile } from '@/firebase/auth/user-profile';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';

const formSchema = z.object({
    name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
    email: z.string().email({ message: 'Invalid email address.' }),
    department: z.string().min(1, { message: 'Department is required.' }),
    phone: z.string().min(10, { message: 'Phone number must be at least 10 digits.'}),
    otp: z.string().optional(),
});

export default function StudentSignupPage() {
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [otpSent, setOtpSent] = useState(false);

  useEffect(() => {
    if (auth && !window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth,'recaptcha-container', {
        'size': 'invisible',
        'callback': () => {
          // reCAPTCHA solved, allow signInWithPhoneNumber.
        }
      });
    }
  }, [auth]);


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      department: '',
      otp: '',
    },
  });

  async function onSendOtp(values: z.infer<typeof formSchema>) {
    if (!auth || !firestore) return;
    try {
        const usersRef = collection(firestore, "users");
        const q = query(usersRef, where("phone", "==", values.phone));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            toast({
                variant: 'destructive',
                title: 'Registration Failed',
                description: 'An account with this phone number already exists.',
            });
            return;
        }

        const appVerifier = window.recaptchaVerifier;
        const phoneNumber = `+91${values.phone}`;
        const result = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
        setConfirmationResult(result);
        setOtpSent(true);
        toast({
          title: 'OTP Sent',
          description: 'An OTP has been sent to your phone number.',
        });
    } catch (error: any) {
        console.error('OTP sending failed:', error);
        toast({
            variant: 'destructive',
            title: 'OTP Sending Failed',
            description: 'Could not send OTP. Please check the phone number and try again.',
        });
    }
  }

  async function onVerifyOtp(values: z.infer<typeof formSchema>) {
    if (!confirmationResult || !values.otp) {
        toast({
            variant: 'destructive',
            title: 'Verification Failed',
            description: 'Please enter the OTP.',
        });
        return;
    }
    if (!firestore) return;
    try {
        const userCredential = await confirmationResult.confirm(values.otp);
        const user = userCredential.user;

        if (user) {
            // Re-check just in case another registration happened simultaneously
            const usersRef = collection(firestore, "users");
            const q = query(usersRef, where("phone", "==", values.phone));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                toast({
                    variant: 'destructive',
                    title: 'Registration Failed',
                    description: 'An account with this phone number already exists.',
                });
                await user.delete(); // Clean up the created auth user
                return;
            }

            await createUserProfile(firestore, user.uid, {
                name: values.name,
                email: values.email,
                role: 'student',
                department: values.department,
                phone: values.phone,
            });

            toast({
                title: 'Registration Successful',
                description: 'You can now log in with your new account.',
            });
            router.push('/student/login');
        }
    } catch (error: any) {
        console.error('Signup failed:', error);
        toast({
            variant: 'destructive',
            title: 'Registration Failed',
            description: 'Invalid OTP or an unexpected error occurred.',
        });
    }
  }

  const onSubmit = otpSent ? onVerifyOtp : onSendOtp;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
        <div id="recaptcha-container"></div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Create Student Account</CardTitle>
          <CardDescription>Register as a new student.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" {...field} disabled={otpSent} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="you@example.com"
                        {...field}
                        type="email"
                        disabled={otpSent}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="9876543210"
                        {...field}
                        type="tel"
                        disabled={otpSent}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., CSE"
                        {...field}
                        disabled={otpSent}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
             
              {otpSent && (
                 <FormField
                 control={form.control}
                 name="otp"
                 render={({ field }) => (
                   <FormItem>
                     <FormLabel>Enter OTP</FormLabel>
                     <FormControl>
                       <Input
                         placeholder="123456"
                         {...field}
                         type="text"
                       />
                     </FormControl>
                     <FormMessage />
                   </FormItem>
                 )}
               />
              )}

              <Button type="submit" className="w-full">
                {otpSent ? 'Verify & Sign Up' : 'Send OTP'}
              </Button>
            </form>
          </Form>
          <div className="mt-4 text-center text-sm">
            Already have an account?{' '}
            <Link href="/student/login" className="underline">
              Log in
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
