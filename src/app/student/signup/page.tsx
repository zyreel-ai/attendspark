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
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult, createUserWithEmailAndPassword } from 'firebase/auth';
import { createUserProfile } from '@/firebase/auth/user-profile';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';

const formSchema = z
  .object({
    name: z.string().min(2, { message: 'Full name must be at least 2 characters.' }).max(100, { message: 'Full name cannot exceed 100 characters.' }),
    email: z.string().email({ message: 'Please enter a valid email address.' }),
    phone: z.string().min(10, { message: 'Phone number must be at least 10 digits.' }),
    enrollment: z.string().min(1, { message: 'Enrollment number is required.' }).max(50, { message: 'Enrollment number cannot exceed 50 characters.' }),
    department: z.string().min(1, { message: 'Department is required.' }).max(50, { message: 'Department cannot exceed 50 characters.' }),
    year: z.string().min(1, { message: 'Year or Semester is required.' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
    confirmPassword: z.string(),
    otp: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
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
        'callback': () => {}
      });
    }
  }, [auth]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      enrollment: '',
      department: '',
      year: '',
      password: '',
      confirmPassword: '',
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
        
        const enrollmentQuery = query(usersRef, where("enrollment", "==", values.enrollment));
        const enrollmentQuerySnapshot = await getDocs(enrollmentQuery);
        if (!enrollmentQuerySnapshot.empty) {
            toast({
                variant: 'destructive',
                title: 'Registration Failed',
                description: 'An account with this enrollment number already exists.',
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
        toast({ variant: 'destructive', title: 'Verification Failed', description: 'Please enter the OTP.' });
        return;
    }
    if (!firestore || !auth) return;
    try {
        await confirmationResult.confirm(values.otp);
        
        if (auth.currentUser) await auth.currentUser.delete();
        
        const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
        const user = userCredential.user;

        if (user) {
            await createUserProfile(firestore, user.uid, {
                name: values.name,
                email: values.email,
                phone: values.phone,
                enrollment: values.enrollment,
                department: values.department,
                year: values.year,
                role: 'student',
            });
            toast({ title: 'Registration Successful', description: 'Your student account has been created.' });
            router.push('/student/login');
        }
    } catch (error: any) {
        console.error('Student signup failed:', error);
        let description = 'Invalid OTP or an unexpected error occurred.';
        if (error.code === 'auth/email-already-in-use') {
            description = 'This email is already registered. Please try logging in.';
        }
        toast({ variant: 'destructive', title: 'Registration Failed', description });
    }
  }

  const onSubmit = otpSent ? onVerifyOtp : onSendOtp;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div id="recaptcha-container"></div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Create Student Account</CardTitle>
          <CardDescription>Register to get access to your dashboard.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
             {!otpSent ? (
               <>
                <FormField control={form.control} name="name" render={({ field }) => ( <FormItem> <FormLabel>Full Name</FormLabel> <FormControl> <Input placeholder="e.g., Ravi Kumar" {...field} /> </FormControl> <FormMessage /> </FormItem> )} />
                <FormField control={form.control} name="email" render={({ field }) => ( <FormItem> <FormLabel>Email</FormLabel> <FormControl> <Input placeholder="e.g., ravi@student.com" {...field} type="email" /> </FormControl> <FormMessage /> </FormItem> )} />
                <FormField control={form.control} name="phone" render={({ field }) => ( <FormItem> <FormLabel>Phone Number</FormLabel> <FormControl> <Input placeholder="e.g., 9876543210" {...field} type="tel" /> </FormControl> <FormMessage /> </FormItem> )} />
                <FormField control={form.control} name="enrollment" render={({ field }) => ( <FormItem> <FormLabel>Enrollment / Hall Ticket Number</FormLabel> <FormControl> <Input placeholder="e.g., H2021CSE123" {...field} /> </FormControl> <FormMessage /> </FormItem> )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="department" render={({ field }) => ( <FormItem> <FormLabel>Department</FormLabel> <FormControl> <Input placeholder="e.g., CSE" {...field} /> </FormControl> <FormMessage /> </FormItem> )} />
                  <FormField control={form.control} name="year" render={({ field }) => ( <FormItem> <FormLabel>Year / Semester</FormLabel> <FormControl> <Input placeholder="e.g., 3rd Year" {...field} /> </FormControl> <FormMessage /> </FormItem> )} />
                </div>
                <FormField control={form.control} name="password" render={({ field }) => ( <FormItem> <FormLabel>Password</FormLabel> <FormControl> <Input placeholder="Minimum 6 characters" {...field} type="password" /> </FormControl> <FormMessage /> </FormItem> )} />
                <FormField control={form.control} name="confirmPassword" render={({ field }) => ( <FormItem> <FormLabel>Confirm Password</FormLabel> <FormControl> <Input placeholder="Re-enter your password" {...field} type="password" /> </FormControl> <FormMessage /> </FormItem> )} />
              </>
              ) : (
                <FormField control={form.control} name="otp" render={({ field }) => ( <FormItem> <FormLabel>Enter OTP</FormLabel> <FormControl> <Input placeholder="123456" {...field} type="text" /> </FormControl> <FormMessage /> </FormItem> )} />
              )}
              <Button type="submit" className="w-full">
                {otpSent ? 'Verify & Sign Up' : 'Send OTP'}
              </Button>
            </form>
          </Form>
          <div className="mt-4 text-center text-sm">
            Already have an account? <Link href="/student/login" className="underline">Login</Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
