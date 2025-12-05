
'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Link from 'next/link';
import { ShieldCheck, BarChart3, Users, CheckCircle, Smartphone, Briefcase, User, Server, ArrowRight } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function LandingPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center bg-background relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center max-w-6xl w-full px-4">
        
        {/* Header Section */}
        <div className="py-24 sm:py-32 text-center">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/70 animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
              Attend Spark
            </h1>
            <p className="mt-6 text-lg md:text-xl leading-8 text-muted-foreground max-w-3xl mx-auto animate-slideUpAndFade" style={{ animationDelay: '250ms' }}>
              The intelligent platform that fuses seamless attendance marking with fortified, real-time security for the modern educational landscape.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-slideUpAndFade" style={{ animationDelay: '400ms' }}>
              <Link href="/login" passHref>
                <Button size="lg" className="w-full sm:w-auto">Log In & Get Started</Button>
              </Link>
              <Link href="/register" passHref>
                <Button size="lg" variant="outline" className="w-full sm:w-auto">Register Your Account</Button>
              </Link>
            </div>
        </div>

      </div>
    </main>
  );
}
