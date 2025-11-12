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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { useState, useEffect } from 'react';

const formSchema = z.object({
  phone: z.string().min(10, { message: 'Phone number must be at least 10 digits.' }),
  otp: z.string().optional(),
});

export default function StudentLoginPage() {
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [otpSent, setOtpSent] = useState(false);

  useEffect(() => {
    if (auth && !window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
        'callback': () => {},
      });
    }
  }, [auth]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      phone: '',
      otp: '',
    },
  });

  async function onSendOtp(values: z.infer<typeof formSchema>) {
    if (!auth || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Firebase not initialized.' });
      return;
    }
    try {
      const usersRef = collection(firestore, 'users');
      const q = query(usersRef, where('phone', '==', values.phone), where('role', '==', 'student'));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        toast({
          variant: 'destructive',
          title: 'Authorization Failed',
          description: 'No student account found with this phone number.',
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
        description: error.message || 'Could not send OTP.',
      });
    }
  }

  async function onVerifyOtp(values: z.infer<typeof formSchema>) {
    if (!confirmationResult || !values.otp || !auth || !firestore) {
      toast({ variant: 'destructive', title: 'Verification Failed', description: 'Please enter the OTP.' });
      return;
    }
    try {
      const result = await confirmationResult.confirm(values.otp);
      const user = result.user;

      if (user) {
        // After OTP verification, check role from Firestore
        const userDocRef = doc(firestore, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists() && userDocSnap.data().role === 'student') {
            toast({
              title: 'Login Successful',
              description: 'Redirecting to your dashboard...',
            });
            router.push('/student/dashboard');
        } else {
             await auth.signOut();
             toast({
              variant: 'destructive',
              title: 'Authorization Failed',
              description: 'You do not have student privileges.',
            });
        }
      } else {
        await auth.signOut();
        toast({
          variant: 'destructive',
          title: 'Login Failed',
          description: 'Could not verify OTP. Please try again.',
        });
      }
    } catch (error: any) {
      console.error('Login failed:', error);
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: 'Invalid OTP or an unexpected error occurred.',
      });
    }
  }
  
  const onSubmit = otpSent ? onVerifyOtp : onSendOtp;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div id="recaptcha-container"></div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">Student Login</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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

              {otpSent && (
                <FormField
                  control={form.control}
                  name="otp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Enter OTP</FormLabel>
                      <FormControl>
                        <Input placeholder="123456" {...field} type="text" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              
              <Button type="submit" className="w-full">
                {otpSent ? 'Verify & Login' : 'Send OTP'}
              </Button>
            </form>
          </Form>
          <div className="mt-4 text-center text-sm">
            Don&apos;t have an account?{' '}
            <Link href="/student/signup" className="underline">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
