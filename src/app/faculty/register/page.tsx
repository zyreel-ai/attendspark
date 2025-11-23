
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2, Eye, EyeOff, Camera } from 'lucide-react';

export default function FacultyRegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (!email.endsWith('.edu')) { // Example domain check
        toast.error("Please use an official college email address ending in .edu");
        setIsLoading(false);
        return;
    }

    toast.info("Saving your details...");

    const registrationData = { name, email, phone: `+91${phone}`, password };
    localStorage.setItem('facultyRegistrationData', JSON.stringify(registrationData));
    
    setTimeout(() => {
      router.push('/faculty/register/step-2');
      setIsLoading(false);
    }, 1000);
  };

  return (
    <form onSubmit={handleRegister}>
      <CardContent className="grid gap-4 p-6 pt-0">
        <div className="flex flex-col items-center gap-4">
          <div className="relative group">
            <div className="h-24 w-24 rounded-full bg-muted flex items-center justify-center border-2 border-dashed border-destructive/50 cursor-pointer transition-all group-hover:border-destructive group-hover:bg-destructive/10">
              <div className="text-center text-destructive/80 group-hover:text-destructive">
                <Camera className="h-8 w-8 mx-auto" />
                <span className="text-xs font-semibold">Upload Photo*</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="name">Full Name</Label>
          <Input
            id="name"
            type="text"
            placeholder="Dr. Jane Smith"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isLoading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Official Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="jane.smith@university.edu"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number</Label>
          <div className="flex items-center">
            <span className="inline-flex items-center px-3 h-10 border border-r-0 rounded-l-md bg-muted text-muted-foreground text-sm">
              +91
            </span>
            <Input
              id="phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              disabled={isLoading}
              maxLength={10}
              placeholder="10-digit mobile number"
              className="rounded-l-none"
            />
          </div>
        </div>

        <div className="space-y-2 relative">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            className="pr-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-1 top-7 h-7 w-7 text-muted-foreground"
            onClick={() => setShowPassword(prev => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
        <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Input id="role" value="Faculty / Teacher" disabled />
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-4 p-6 pt-0">
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Next Step'}
        </Button>
         <p className="text-center text-sm text-muted-foreground pt-2">
          Already have an account?{' '}
          <Link href="/login" className="underline underline-offset-4 hover:text-primary">
            Sign In
          </Link>
        </p>
      </CardFooter>
    </form>
  );
}
