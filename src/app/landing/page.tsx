
'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { User, Briefcase, Shield, CheckCircle } from 'lucide-react';
import '../landing-page.css';

const studentFeatures = [
    "One-Tap Attendance: Mark attendance securely using QR, Ultrasonic, or manual codes.",
    "Real-Time Timetable: View your complete weekly schedule with live class status updates.",
    "Instant Analytics: Track your personal attendance percentage across all subjects in real-time.",
    "Device Security: Cryptographically bind your device for a password-free, tamper-proof experience.",
    "Security Alerts: Receive instant notifications for class updates and potential security issues.",
];

const facultyFeatures = [
    "Multi-Mode Attendance: Choose from QR-only, Ultrasonic, or Hybrid (QR + Ultrasonic) modes per class.",
    "Live Session Control: Start, manage, and monitor sessions with auto-regenerating QR codes and live rosters.",
    "Real-Time Roster: Watch as students check in, with a live count and list of present vs. absent students.",
    "Detailed Analytics: Access historical data for every class and individual student performance.",
    "Manual Entry: Handle special cases or technical issues with a secure manual attendance override.",
    "Proxy Detection: Get real-time alerts for potential proxy attendance attempts flagged by the engine.",
];

const adminFeatures = [
    "Campus-Wide Dashboard: Oversee all live sessions, user counts, and campus-wide statistics in real-time.",
    "Full User Management: Centrally create, edit, and manage all student, faculty, and admin profiles.",
    "Master Timetable Control: Manage all courses, rooms, and the master class schedule for the institution.",
    "Anti-Proxy Engine: Fine-tune the detection engine with adjustable security thresholds for QR, Ultrasonic, and device binding.",
    "System Diagnostics: Perform real-time health checks on all core services, from QR generation to database integrity.",
    "Advanced Security Panel: Monitor and manage cryptographic device binding and revoke access for any user's device."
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
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center text-center max-w-5xl animate-fadeIn">
        
        {/* Header Section */}
        <div className="py-12">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
              Welcome to <span className="text-primary">AttendSpark</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-muted-foreground max-w-2xl mx-auto animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
              The future of attendance management is here. Effortless, secure, and real-time tracking for modern educational institutions.
            </p>
            <div className="mt-10 flex items-center justify-center gap-x-6 animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
              <Link href="/login" passHref>
                <Button size="lg">Get Started & Login</Button>
              </Link>
               <p className="text-sm text-muted-foreground ml-4">
                    <Link href="/register" className="underline font-semibold hover:text-primary">
                        or Register Now
                    </Link>
                </p>
            </div>
        </div>

        {/* Features Section */}
        <div className="w-full mx-auto mt-16">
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
