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
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { createUserProfile } from '@/firebase/auth/user-profile';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';

const formSchema = z
  .object({
    name: z.string().min(2, { message: 'Full name must be at least 2 characters.' }),
    email: z.string().email({ message: 'Please enter a valid email address.' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
    confirmPassword: z.string(),
    hallTicketNumber: z.string().min(1, { message: 'Hall Ticket number is required.' }),
    phone: z.string().min(10, { message: 'Phone number must be at least 10 digits.' }),
    department: z.string({ required_error: "Please select a department."}),
    year: z.string({ required_error: "Please select a year."}),
    section: z.string({ required_error: "Please select a section."}),
    dob: z.string().min(1, { message: 'Date of birth is required.' }),
    gender: z.string({ required_error: "Please select a gender."}),
    address: z.string().min(1, { message: 'Address is required.' }),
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

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      hallTicketNumber: '',
      phone: '',
      address: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!firestore || !auth) return;
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;

      if (user) {
        await createUserProfile(firestore, user.uid, {
          name: values.name,
          email: values.email,
          phone: values.phone,
          hallTicketNumber: values.hallTicketNumber,
          department: values.department,
          year: values.year,
          section: values.section,
          dob: values.dob,
          gender: values.gender,
          address: values.address,
          role: 'student',
        });
        toast({ title: 'Registration Successful' });
        router.push('/student/login');
      }
    } catch (error: any) {
      console.error('Student signup failed:', error);
      let description = 'An unexpected error occurred.';
      if (error.code === 'auth/email-already-in-use') {
        description = 'This email is already registered. Please try logging in.';
      }
      toast({ variant: 'destructive', title: 'Registration Failed', description });
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-background to-muted/40 p-4">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-primary">AttendSpark</h1>
        <p className="text-muted-foreground">Student Portal</p>
      </div>
      <Card className="w-full max-w-lg shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl">Create Student Account</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => ( <FormItem> <FormLabel>Full Name</FormLabel> <FormControl> <Input placeholder="e.g., Ravi Kumar" {...field} /> </FormControl> <FormMessage /> </FormItem> )} />
              <FormField control={form.control} name="email" render={({ field }) => ( <FormItem> <FormLabel>Email</FormLabel> <FormControl> <Input placeholder="e.g., ravi@student.com" {...field} type="email" /> </FormControl> <FormMessage /> </FormItem> )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="password" render={({ field }) => ( <FormItem> <FormLabel>Password</FormLabel> <FormControl> <Input placeholder="Minimum 6 characters" {...field} type="password" /> </FormControl> <FormMessage /> </FormItem> )} />
                <FormField control={form.control} name="confirmPassword" render={({ field }) => ( <FormItem> <FormLabel>Confirm Password</FormLabel> <FormControl> <Input placeholder="Re-enter your password" {...field} type="password" /> </FormControl> <FormMessage /> </FormItem> )} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="hallTicketNumber" render={({ field }) => ( <FormItem> <FormLabel>Hall Ticket Number</FormLabel> <FormControl> <Input placeholder="e.g., 21A91A05J4" {...field} /> </FormControl> <FormMessage /> </FormItem> )} />
                <FormField control={form.control} name="phone" render={({ field }) => ( <FormItem> <FormLabel>Phone Number</FormLabel> <FormControl> <Input placeholder="e.g., 9876543210" {...field} type="tel" /> </FormControl> <FormMessage /> </FormItem> )} />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <FormField control={form.control} name="department" render={({ field }) => ( <FormItem> <FormLabel>Department</FormLabel> <Select onValueChange={field.onChange} defaultValue={field.value}> <FormControl> <SelectTrigger> <SelectValue placeholder="Select..." /> </SelectTrigger> </FormControl> <SelectContent> <SelectItem value="CSE">CSE</SelectItem> <SelectItem value="ECE">ECE</SelectItem> <SelectItem value="EEE">EEE</SelectItem> <SelectItem value="MECH">MECH</SelectItem> <SelectItem value="CIVIL">CIVIL</SelectItem> </SelectContent> </Select> <FormMessage /> </FormItem> )} />
                <FormField control={form.control} name="year" render={({ field }) => ( <FormItem> <FormLabel>Year</FormLabel> <Select onValueChange={field.onChange} defaultValue={field.value}> <FormControl> <SelectTrigger> <SelectValue placeholder="Select..." /> </SelectTrigger> </FormControl> <SelectContent> <SelectItem value="1st">1st</SelectItem> <SelectItem value="2nd">2nd</SelectItem> <SelectItem value="3rd">3rd</SelectItem> <SelectItem value="4th">4th</SelectItem> </SelectContent> </Select> <FormMessage /> </FormItem> )} />
                <FormField control={form.control} name="section" render={({ field }) => ( <FormItem> <FormLabel>Section</FormLabel> <Select onValueChange={field.onChange} defaultValue={field.value}> <FormControl> <SelectTrigger> <SelectValue placeholder="Select..." /> </SelectTrigger> </FormControl> <SelectContent> <SelectItem value="A">A</SelectItem> <SelectItem value="B">B</SelectItem> <SelectItem value="C">C</SelectItem> </SelectContent> </Select> <FormMessage /> </FormItem> )} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="dob" render={({ field }) => ( <FormItem> <FormLabel>Date of Birth</FormLabel> <FormControl> <Input {...field} type="date" /> </FormControl> <FormMessage /> </FormItem> )} />
                <FormField control={form.control} name="gender" render={({ field }) => ( <FormItem> <FormLabel>Gender</FormLabel> <FormControl> <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex items-center space-x-4 pt-2"> <FormItem className="flex items-center space-x-2"> <FormControl> <RadioGroupItem value="Male" id="male" /> </FormControl> <FormLabel htmlFor="male" className="font-normal">Male</FormLabel> </FormItem> <FormItem className="flex items-center space-x-2"> <FormControl> <RadioGroupItem value="Female" id="female" /> </FormControl> <FormLabel htmlFor="female" className="font-normal">Female</FormLabel> </FormItem> <FormItem className="flex items-center space-x-2"> <FormControl> <RadioGroupItem value="Other" id="other" /> </FormControl> <FormLabel htmlFor="other" className="font-normal">Other</FormLabel> </FormItem> </RadioGroup> </FormControl> <FormMessage /> </FormItem> )} />
              </div>
              <FormField control={form.control} name="address" render={({ field }) => ( <FormItem> <FormLabel>Address</FormLabel> <FormControl> <Textarea placeholder="Enter your full address" {...field} /> </FormControl> <FormMessage /> </FormItem> )} />
              <Button type="submit" className="w-full">Register</Button>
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
