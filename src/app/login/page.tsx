
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useAuth } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const auth = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
        toast.error("Authentication service is not available.");
        return;
    }
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success('Logged in successfully!');
      // Redirect to the root router page, which will handle role-based redirection.
      router.push('/'); 
    } catch (error: any) {
      console.error('Login Error:', error);
      toast.error('Login Failed', {
        description: error.code === 'auth/invalid-credential' 
          ? 'Invalid email or password. Please try again.'
          : error.message || 'An unexpected error occurred.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <Card className="w-full max-w-sm animate-slideUpAndFade z-10 bg-card/90 backdrop-blur-sm shadow-md">
        <form onSubmit={handleLogin}>
          <CardHeader className="text-center p-6">
            <CardTitle className="text-2xl pt-2 animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>Welcome Back</CardTitle>
            <CardDescription className="animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>Enter your credentials to access your dashboard.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="space-y-2 animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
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
            <div className="space-y-2 relative animate-slideUpAndFade" style={{ animationDelay: '400ms' }}>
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
          </CardContent>
          <CardFooter className="flex flex-col gap-4 animate-slideUpAndFade" style={{ animationDelay: '500ms' }}>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Login'}
            </Button>
             <p className="text-center text-sm text-muted-foreground pt-2">
              Don't have an account?{' '}
              <Link href="/register" className="underline underline-offset-4 hover:text-primary">
                Register
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </main>
  );
}
