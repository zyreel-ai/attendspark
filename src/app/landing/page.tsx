
'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Link from 'next/link';
import { ShieldCheck, QrCode, Waves, BarChart3, Users, CheckCircle } from 'lucide-react';

const StepCard = ({ icon, title, description, delay }: { icon: React.ReactNode, title: string, description: string, delay: number }) => (
    <div className="text-center flex flex-col items-center animate-slideUpAndFade" style={{ animationDelay: `${delay}ms` }}>
        <div className="flex items-center justify-center h-16 w-16 mb-4 rounded-full bg-primary/10 text-primary">
            {icon}
        </div>
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm">{description}</p>
    </div>
);

const TechCard = ({ icon, title, description, delay }: { icon: React.ReactNode, title: string, description: string, delay: number }) => (
     <Card 
        className="text-left animate-slideUpAndFade bg-card/60 backdrop-blur-sm border-white/10 ring-1 ring-inset ring-white/10 transition-all duration-300 hover:bg-card/70 hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-1" 
        style={{ animationDelay: `${delay}ms`}}
    >
        <CardHeader className="flex flex-row items-center gap-4">
            <div className="flex-shrink-0">{icon}</div>
            <div>
                <CardTitle>{title}</CardTitle>
                <CardDescription className="mt-1">{description}</CardDescription>
            </div>
        </CardHeader>
    </Card>
);

export default function LandingPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center bg-background relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center text-center max-w-6xl w-full px-4">
        
        {/* Header Section */}
        <div className="py-20 sm:py-28">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
              The Future of Attendance is Here.
            </h1>
            <p className="mt-6 text-lg leading-8 text-muted-foreground max-w-3xl mx-auto animate-slideUpAndFade" style={{ animationDelay: '250ms' }}>
              AttendSpark replaces outdated manual methods with a secure, real-time, and multi-factor system designed for the modern campus.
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
        
        {/* How It Works Section */}
        <div className="py-16 sm:py-24 w-full">
            <h2 className="text-3xl font-bold tracking-tight text-center mb-12 animate-slideUpAndFade" style={{ animationDelay: '500ms' }}>Effortless, Secure, and Instant</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                <StepCard
                    icon={<QrCode className="h-8 w-8" />}
                    title="1. Start a Session"
                    description="Faculty initiates a secure session, generating a dynamic QR code and an inaudible ultrasonic token."
                    delay={600}
                />
                <StepCard
                    icon={<CheckCircle className="h-8 w-8" />}
                    title="2. Students Verify"
                    description="Students scan the code. The app simultaneously verifies their physical presence via the ultrasonic token."
                    delay={750}
                />
                <StepCard
                    icon={<BarChart3 className="h-8 w-8" />}
                    title="3. Real-Time Analytics"
                    description="Attendance is marked instantly. All roles—student, faculty, and admin—see the data reflected in real-time."
                    delay={900}
                />
            </div>
        </div>

        {/* Core Technologies Section */}
        <div className="py-16 sm:py-24 w-full">
             <h2 className="text-3xl font-bold tracking-tight text-center mb-12 animate-slideUpAndFade" style={{ animationDelay: '1000ms' }}>Powered by Advanced Technology</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <TechCard
                    icon={<QrCode className="h-10 w-10 text-blue-400"/>}
                    title="Dynamic QR Codes"
                    description="Codes regenerate automatically and are cryptographically signed, preventing screenshots and replay attacks."
                    delay={1100}
                />
                 <TechCard
                    icon={<Waves className="h-10 w-10 text-green-400"/>}
                    title="Ultrasonic Proximity Verification"
                    description="Inaudible sound waves verify a student's physical presence in the classroom, defeating remote proxy attempts."
                    delay={1200}
                />
                 <TechCard
                    icon={<ShieldCheck className="h-10 w-10 text-purple-400"/>}
                    title="Real-Time Security Engine"
                    description="Our backend analyzes each attempt, flagging anomalies and providing administrators with actionable alerts."
                    delay={1300}
                />
                 <TechCard
                    icon={<Users className="h-10 w-10 text-orange-400"/>}
                    title="Role-Based Dashboards"
                    description="Tailored interfaces for Students, Faculty, and Admins provide the exact tools and data each role needs."
                    delay={1400}
                />
            </div>
        </div>

        {/* Final CTA Section */}
        <div className="py-20 sm:py-28 text-center w-full">
            <h2 className="text-3xl font-bold tracking-tight animate-slideUpAndFade" style={{ animationDelay: '1500ms' }}>Ready to Modernize Your Campus?</h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto animate-slideUpAndFade" style={{ animationDelay: '1600ms' }}>
                Join the institutions embracing a smarter, more secure way to manage attendance.
            </p>
             <div className="mt-8 flex items-center justify-center animate-slideUpAndFade" style={{ animationDelay: '1700ms' }}>
              <Link href="/register" passHref>
                <Button size="lg">Create an Account Today</Button>
              </Link>
            </div>
        </div>

      </div>
    </main>
  );
}
