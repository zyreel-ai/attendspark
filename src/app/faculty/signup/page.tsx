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
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult, createUserWithEmailAndPassword } from 'firebase/auth';
import { createUserProfile } from '@/firebase/auth/user-profile';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';


const formSchema = z.object({
    name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
    email: z.string().email({ message: 'Invalid email address.' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
    department: z.string().min(1, {message: 'Department is required.'}),
    phone: z.string().min(10, { message: 'Phone number must be at least 10 digits.'}),
    otp: z.string().optional(),
});

export default function FacultySignupPage() {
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
      password: '',
      phone: '',
      department: '',
      otp: '',
    },
  });

  async function onSendOtp(values: z.infer<typeof formSchema>) {
    if (!auth || !firestore) return;
    try {
        const usersRef = collection(firestore, "users");
        
        const phoneQuery = query(usersRef, where("phone", "==", values.phone));
        const phoneQuerySnapshot = await getDocs(phoneQuery);
        if (!phoneQuerySnapshot.empty) {
            toast({
                variant: 'destructive',
                title: 'Registration Failed',
                description: 'An account with this phone number already exists.',
            });
            return;
        }

        const emailQuery = query(usersRef, where("email", "==", values.email));
        const emailQuerySnapshot = await getDocs(emailQuery);
        if (!emailQuerySnapshot.empty) {
            toast({
                variant: 'destructive',
                title: 'Registration Failed',
                description: 'An account with this email address already exists.',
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
            description: error.message || 'Could not send OTP. Please check the phone number and try again.',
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
    if (!firestore || !auth) return;
    try {
        await confirmationResult.confirm(values.otp);
        
        // At this point, the user is signed in with their phone number.
        // Now, we create an email/password account and link it.
        // For simplicity in this flow, we'll just create the user profile against a new email/password user
        // and assume the phone number is now verified.
        
        if (auth.currentUser) {
            await auth.currentUser.delete(); // Delete the temporary phone auth user
        }
        
        const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
        const user = userCredential.user;

        if (user) {
            await createUserProfile(firestore, user.uid, {
                name: values.name,
                email: values.email,
                role: 'faculty',
                department: values.department,
                phone: values.phone,
            });

            toast({
                title: 'Registration Successful',
                description: 'You can now log in with your new account.',
            });
            router.push('/faculty/login');
        }
    } catch (error: any) {
        console.error('Signup failed:', error);
        let description = 'Invalid OTP or an unexpected error occurred.';
        if (error.code === 'auth/email-already-in-use') {
            description = 'This email is already in use.';
        }
        toast({
            variant: 'destructive',
            title: 'Registration Failed',
            description: description,
        });
    }
  }

  const onSubmit = otpSent ? onVerifyOtp : onSendOtp;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
       <div id="recaptcha-container"></div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Create Faculty Account</CardTitle>
          <CardDescription>Register as a new faculty member.</CardDescription>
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
                      <Input placeholder="Dr. John Doe" {...field} disabled={otpSent}/>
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
                    name="password"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                        <Input
                            placeholder="••••••••"
                            {...field}
                            type="password"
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
                        placeholder="e.g., Computer Science"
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
            <Link href="/faculty/login" className="underline">
              Log in
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
