
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2, Eye, EyeOff } from 'lucide-react';

export default function AdminRegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [institutionCode, setInstitutionCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    toast.info("Saving your details...");

    const registrationData = { name, email, phone: `+91${phone}`, institutionName, institutionCode, password };
    localStorage.setItem('adminRegistrationData', JSON.stringify(registrationData));
    
    setTimeout(() => {
      router.push('/admin/register/step-2');
      setIsLoading(false);
    }, 1000);
  };

  return (
    <form onSubmit={handleRegister}>
      <CardContent className="grid gap-4 p-6 pt-0">
        <div className="space-y-2">
          <Label htmlFor="name">Full Name</Label>
          <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} disabled={isLoading} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Official Email</Label>
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoading} />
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
          <Input id="password" type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} disabled={isLoading} className="pr-10" />
          <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-7 h-7 w-7 text-muted-foreground" onClick={() => setShowPassword(prev => !prev)}>
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
                <Label htmlFor="institutionName">Institution Name</Label>
                <Input id="institutionName" required value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} disabled={isLoading} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="institutionCode">Short Code</Label>
                <Input id="institutionCode" required value={institutionCode} onChange={(e) => setInstitutionCode(e.target.value)} disabled={isLoading} placeholder="e.g., MIT, SVCET" />
            </div>
        </div>
        <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Input id="role" value="Administrator" disabled />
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
