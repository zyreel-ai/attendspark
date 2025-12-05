
'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Link from 'next/link';
import { ShieldCheck, QrCode, Waves, BarChart3, Users, CheckCircle, Smartphone, Briefcase, User, Server, ArrowRight } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const FeatureCard = ({ icon, title, description, delay }: { icon: React.ReactNode, title: string, description: string, delay: number }) => (
     <div className="flex items-start gap-4 animate-slideUpAndFade" style={{ animationDelay: `${delay}ms`}}>
        <div className="flex-shrink-0 mt-1 h-8 w-8 flex items-center justify-center rounded-lg bg-primary/10 text-primary">
            {icon}
        </div>
        <div>
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="mt-1 text-muted-foreground">{description}</p>
        </div>
    </div>
);


export default function LandingPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center bg-background relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center max-w-6xl w-full px-4">
        
        {/* Header Section */}
        <div className="py-20 sm:py-28 text-center">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
              Attend Spark
            </h1>
            <p className="mt-6 text-lg leading-8 text-muted-foreground max-w-3xl mx-auto animate-slideUpAndFade" style={{ animationDelay: '250ms' }}>
             The intelligent platform that fuses seamless attendance marking with fortified, real-time security for the modern educational landscape.
            </p>
            <div className="mt-10 flex items-center justify-center gap-x-4 animate-slideUpAndFade" style={{ animationDelay: '400ms' }}>
              <Link href="/login" passHref>
                <Button size="lg">Log In & Get Started</Button>
              </Link>
              <Link href="/register" passHref>
                <Button size="lg" variant="outline">Register Your Account</Button>
              </Link>
            </div>
        </div>
        
        {/* Role-Based Features Section */}
        <div className="py-16 sm:py-24 w-full">
            <div className="text-center mb-16">
                 <h2 className="text-3xl font-bold tracking-tight text-center animate-slideUpAndFade" style={{ animationDelay: '500ms' }}>Tailored for Every Role</h2>
                 <p className="mt-3 text-lg text-muted-foreground max-w-2xl mx-auto animate-slideUpAndFade" style={{ animationDelay: '600ms' }}>
                    Powerful, intuitive features designed specifically for students, faculty, and administrators.
                 </p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-8">
                {/* For Students */}
                <Card className="bg-card/60 backdrop-blur-sm animate-slideUpAndFade" style={{ animationDelay: '700ms' }}>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3 text-xl"><User className="h-6 w-6 text-blue-500" />For Students</CardTitle>
                        <CardDescription>A fast, secure, and transparent attendance experience.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <FeatureCard icon={<CheckCircle size={20}/>} title="One-Tap Attendance" description="Mark attendance securely using QR, Ultrasonic, or manual codes." delay={800}/>
                        <FeatureCard icon={<BarChart3 size={20}/>} title="Instant Analytics" description="Track your personal attendance percentage across all subjects in real-time." delay={850}/>
                        <FeatureCard icon={<ShieldCheck size={20}/>} title="Security Alerts" description="Receive instant notifications for class updates and potential security issues." delay={900}/>
                    </CardContent>
                </Card>

                {/* For Faculty */}
                 <Card className="bg-card/60 backdrop-blur-sm animate-slideUpAndFade" style={{ animationDelay: '800ms' }}>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3 text-xl"><Briefcase className="h-6 w-6 text-green-500" />For Faculty</CardTitle>
                         <CardDescription>Full control over your classroom and deep analytical insights.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                         <FeatureCard icon={<QrCode size={20}/>} title="Multi-Mode Attendance" description="Choose from QR-only, Ultrasonic, or Hybrid modes per class." delay={900}/>
                         <FeatureCard icon={<Waves size={20}/>} title="Live Session Control" description="Manage sessions with auto-regenerating codes and a real-time roster." delay={950}/>
                         <FeatureCard icon={<Users size={20}/>} title="Detailed Analytics" description="Access historical data for every class and individual student performance." delay={1000}/>
                    </CardContent>
                </Card>

                {/* For Admins */}
                 <Card className="bg-card/60 backdrop-blur-sm animate-slideUpAndFade" style={{ animationDelay: '900ms' }}>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3 text-xl"><ShieldCheck className="h-6 w-6 text-purple-500" />For Admins</CardTitle>
                         <CardDescription>Campus-wide oversight, user management, and system security.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                         <FeatureCard icon={<Server size={20}/>} title="Campus-Wide Dashboard" description="Oversee all live sessions, user counts, and statistics in real-time." delay={1000}/>
                         <FeatureCard icon={<Smartphone size={20}/>} title="Full User Management" description="Centrally create, edit, and manage all student, faculty, and admin profiles." delay={1050}/>
                         <FeatureCard icon={<ShieldCheck size={20}/>} title="Anti-Proxy Engine" description="Fine-tune the detection engine with adjustable security thresholds." delay={1100}/>
                    </CardContent>
                </Card>
            </div>
        </div>
      </div>
    </main>
  );
}
