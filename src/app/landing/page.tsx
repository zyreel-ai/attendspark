
'use client';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import Image from 'next/image';
import { GraduationCap, Briefcase, Shield } from 'lucide-react';
import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function LandingPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user) {
        // If user is logged in, AuthGuard will handle redirection.
        // We can preemptively push them to a known route to trigger it.
        router.push('/student/dashboard');
    }
  }, [user, isUserLoading, router]);

  return (
    <main className="flex min-h-screen w-full flex-col items-center bg-background relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      
      <div className="z-10 flex flex-col items-center max-w-6xl w-full px-4">
        
        <div className="py-24 sm:py-32 text-center">
            <div className="animate-slideUpAndFade" style={{ animationDelay: '50ms' }}>
              <Image 
                src="/logo.png" 
                alt="Attend Spark Logo"
                width={80}
                height={80}
                className="mx-auto mb-6"
                priority
              />
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/70 animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
              AttendSpark
            </h1>
            <p className="mt-6 text-lg md:text-xl leading-8 text-muted-foreground max-w-3xl mx-auto animate-slideUpAndFade" style={{ animationDelay: '250ms' }}>
              The Future of Intelligent Attendance Management
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-slideUpAndFade" style={{ animationDelay: '400ms' }}>
              <Link href="/login" passHref>
                <Button size="lg" className="w-full sm:w-auto transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg">Log In & Get Started</Button>
              </Link>
              <Link href="/register" passHref>
                <Button size="lg" variant="outline" className="w-full sm:w-auto transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg">Register Your Account</Button>
              </Link>
            </div>
        </div>

      </div>
    </main>
  );
}
