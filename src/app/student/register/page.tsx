
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2, Eye, EyeOff, User, Camera } from 'lucide-react';

export default function StudentRegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    toast.info("Account creation is for demonstration. Redirecting...");

    // In a real app, you would handle Firebase registration here.
    // await createUserWithEmailAndPassword(auth, email, password);
    
    setTimeout(() => {
      // Redirect to the next step
      router.push('/student/register/step-2');
      setIsLoading(false);
    }, 1500);
  };

  return (
    <Card className="w-full animate-slideUpAndFade z-10 bg-card/90 backdrop-blur-sm shadow-md">
      <form onSubmit={handleRegister}>
        <CardHeader className="text-center p-6">
          <CardTitle className="text-2xl pt-2">Create Your Student Account</CardTitle>
          <CardDescription>Step 1/3: Basic Information</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">

          <div className="flex flex-col items-center gap-4">
              <div className="relative">
                  <div className="h-24 w-24 rounded-full bg-muted flex items-center justify-center border-2 border-dashed">
                      <User className="h-10 w-10 text-muted-foreground" />
                  </div>
                   <Button type="button" size="icon" className="absolute bottom-0 right-0 h-8 w-8 rounded-full">
                        <Camera className="h-4 w-4" />
                   </Button>
              </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              type="text"
              placeholder="John Doe"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="m@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
            />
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
              <Input id="role" value="Student" disabled />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Account & Continue'}
          </Button>
           <p className="text-center text-sm text-muted-foreground pt-2">
            Already have an account?{' '}
            <Link href="/login" className="underline underline-offset-4 hover:text-primary">
              Sign In
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
