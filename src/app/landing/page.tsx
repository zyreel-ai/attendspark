
'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { User, Briefcase, Shield, CheckCircle } from 'lucide-react';
import '../landing-page.css';

const studentFeatures = [
    "View your weekly timetable in real-time.",
    "Mark attendance with a secure QR code scanner.",
    "Track your attendance statistics for all classes.",
    "Receive instant notifications for security alerts."
];

const facultyFeatures = [
    "Start and manage live attendance sessions.",
    "Use QR, Ultrasonic, or Hybrid modes for security.",
    "View a real-time roster of present/absent students.",
    "Analyze attendance data for your classes."
];

const adminFeatures = [
    "Manage all users, classes, and timetables.",
    "Monitor all active sessions across campus.",
    "Review and act on high-security proxy alerts.",
    "Access campus-wide attendance analytics."
];

const FeatureCard = ({ icon, title, features, delay }: { icon: React.ReactNode, title: string, features: string[], delay: number }) => (
    <Card className="feature-card animate-slideUpAndFade text-left" style={{ animationDelay: `${delay}ms`}}>
        <CardHeader className="flex flex-row items-center gap-4">
            {icon}
            <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
            <ul className="space-y-2 text-muted-foreground">
                {features.map((feature, i) => (
                    <li 
                        key={i} 
                        className="flex items-start animate-slideUpAndFade"
                        style={{ animationDelay: `${delay + (i + 1) * 150}ms`}}
                    >
                        <CheckCircle className="h-4 w-4 mr-2 mt-1 shrink-0 text-primary" />
                        <span>{feature}</span>
                    </li>
                ))}
            </ul>
        </CardContent>
    </Card>
);


export default function LandingPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 pb-16 relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center text-center max-w-4xl animate-fadeIn">
        
        {/* Header Section */}
        <div className="py-12">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
              Welcome to <span className="text-primary">AttendSpark</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-muted-foreground max-w-2xl mx-auto animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
              The future of attendance management is here. Effortless, secure, and real-time tracking for modern educational institutions.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
              <Link href="/login" passHref>
                <Button size="lg">Get Started</Button>
              </Link>
               <p className="text-sm text-muted-foreground mt-2 sm:mt-0">
                    Don't have an account?{' '}
                    <Link href="/register" className="underline font-semibold hover:text-primary">
                        Register Now
                    </Link>
                </p>
            </div>
        </div>

        {/* Features Section */}
        <div className="w-full max-w-4xl mx-auto mt-16">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <FeatureCard 
                    icon={<User className="h-8 w-8 text-blue-500" />}
                    title="For Students"
                    features={studentFeatures}
                    delay={500}
                />
                <FeatureCard 
                    icon={<Briefcase className="h-8 w-8 text-green-500" />}
                    title="For Faculty"
                    features={facultyFeatures}
                    delay={650}
                />
                <FeatureCard 
                    icon={<Shield className="h-8 w-8 text-purple-500" />}
                    title="For Admins"
                    features={adminFeatures}
                    delay={800}
                />
            </div>
        </div>
      </div>
    </main>
  );
}
