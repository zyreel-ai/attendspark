
'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowRight, CheckCircle } from 'lucide-react';
import { Card, CardDescription, CardTitle, CardHeader, CardContent } from '@/components/ui/card';

export default function LandingPage() {
  const router = useRouter();

  const features = [
    "Secure email & password login for all roles.",
    "Real-time attendance tracking with instant updates.",
    "Role-specific dashboards for Students, Faculty, and Admins.",
    "Dynamic QR code generation for secure sessions."
  ];

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 md:p-8 overflow-hidden relative">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 w-full max-w-4xl mx-auto">
          <div className="flex flex-col items-center justify-center gap-6 text-center animate-fadeIn p-6 md:p-8 rounded-lg bg-card/60 backdrop-blur-xl">
            <h1 className="text-4xl md:text-7xl font-bold tracking-tight animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
              AttendSpark
            </h1>
            <p className="max-w-2xl text-md md:text-lg text-foreground/80 animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
              The definitive platform for effortless attendance automation. Smart, simple, and secure tracking for the modern campus.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 mt-4 animate-slideUpAndFade" style={{ animationDelay: '500ms' }}>
                <Button size="lg" onClick={() => router.push('/login')}>
                    Get Started <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
            </div>
             <div className="mt-4 text-center text-sm text-muted-foreground animate-slideUpAndFade" style={{ animationDelay: '600ms' }}>
                Have an account?{' '}
                <a href="/login" className="underline text-primary/90 hover:text-primary">
                    Sign In
                </a>
            </div>
          </div>
          
           <Card className="mt-12 animate-slideUpAndFade" style={{ animationDelay: '700ms' }}>
                <CardHeader>
                    <CardTitle>Core Features</CardTitle>
                </CardHeader>
                <CardContent>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                        {features.map((point, index) => (
                            <li key={index} className="flex items-start">
                                <CheckCircle className="h-4 w-4 mr-2 mt-1 text-primary shrink-0" />
                                <span>{point}</span>
                            </li>
                        ))}
                    </ul>
                </CardContent>
           </Card>
      </div>
    </main>
  );
}
