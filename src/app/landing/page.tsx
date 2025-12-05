
'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Link from 'next/link';
import { ShieldCheck, QrCode, Waves, BarChart3, Users, CheckCircle, Smartphone, Briefcase, User, Server, ArrowRight } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const FeatureCard = ({ icon, title, description, delay }: { icon: React.ReactNode, title: string, description: string, delay: number }) => (
     <div className="flex flex-col items-center text-center p-6 animate-slideUpAndFade" style={{ animationDelay: `${delay}ms`}}>
        <div className="flex-shrink-0 h-14 w-14 mb-4 flex items-center justify-center rounded-full bg-primary/10 text-primary">
            {icon}
        </div>
        <div>
            <h3 className="text-xl font-semibold">{title}</h3>
            <p className="mt-2 text-muted-foreground">{description}</p>
        </div>
    </div>
);

const RoleFeature = ({ icon, text }: { icon: React.ReactNode, text: string }) => (
    <div className="flex items-center gap-3">
        {icon}
        <span className="text-muted-foreground">{text}</span>
    </div>
);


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
              Effortless Attendance. Fortified Security. Actionable Insights. The complete attendance solution for modern institutions.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-slideUpAndFade" style={{ animationDelay: '400ms' }}>
              <Link href="/login" passHref>
                <Button size="lg" className="w-full sm:w-auto">Log In to Your Portal</Button>
              </Link>
              <Link href="/register" passHref>
                <Button size="lg" variant="outline" className="w-full sm:w-auto">Create an Account</Button>
              </Link>
            </div>
        </div>
        
        {/* Core Pillars Section */}
        <div className="py-16 sm:py-24 w-full">
             <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
                <FeatureCard 
                    icon={<Smartphone size={28}/>} 
                    title="Seamless Experience" 
                    description="An intuitive, role-based interface ensures students, faculty, and admins can get their tasks done in seconds." 
                    delay={500}
                />
                 <FeatureCard 
                    icon={<ShieldCheck size={28}/>} 
                    title="Ironclad Security" 
                    description="Multi-factor proximity verification using QR and Ultrasonic tokens to eliminate proxy attendance." 
                    delay={650}
                />
                 <FeatureCard 
                    icon={<BarChart3 size={28}/>} 
                    title="Actionable Insights" 
                    description="Real-time analytics provide deep insights into attendance trends for quick and informed decision-making." 
                    delay={800}
                />
             </div>
        </div>

        {/* Role-Based Features Section */}
        <div className="py-16 sm:py-24 w-full max-w-4xl mx-auto">
            <div className="text-center mb-16">
                 <h2 className="text-3xl font-bold tracking-tight text-center animate-slideUpAndFade" style={{ animationDelay: '900ms' }}>Designed for Everyone on Campus</h2>
                 <p className="mt-3 text-lg text-muted-foreground max-w-2xl mx-auto animate-slideUpAndFade" style={{ animationDelay: '1000ms' }}>
                    A tailored experience for every role, ensuring maximum efficiency and engagement.
                 </p>
            </div>
            
            <Tabs defaultValue="student" className="w-full animate-slideUpAndFade" style={{ animationDelay: '1100ms' }}>
                <TabsList className="grid w-full grid-cols-3 h-auto">
                    <TabsTrigger value="student" className="py-2.5"><User className="h-4 w-4 sm:mr-2"/> <span className="hidden sm:inline">Student</span></TabsTrigger>
                    <TabsTrigger value="faculty" className="py-2.5"><Briefcase className="h-4 w-4 sm:mr-2"/> <span className="hidden sm:inline">Faculty</span></TabsTrigger>
                    <TabsTrigger value="admin" className="py-2.5"><Server className="h-4 w-4 sm:mr-2"/> <span className="hidden sm:inline">Admin</span></TabsTrigger>
                </TabsList>
                <TabsContent value="student">
                    <Card className="bg-card/60 backdrop-blur-sm mt-6">
                        <CardHeader>
                            <CardTitle>Empowering Students</CardTitle>
                            <CardDescription>A fast, transparent, and secure attendance experience right from your pocket.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <RoleFeature icon={<CheckCircle className="h-5 w-5 text-green-500" />} text="One-tap secure check-in with QR or manual code." />
                            <RoleFeature icon={<BarChart3 className="h-5 w-5 text-blue-500" />} text="Instantly view your attendance percentage and history." />
                            <RoleFeature icon={<ShieldCheck className="h-5 w-5 text-red-500" />} text="Receive real-time security alerts on your account." />
                        </CardContent>
                    </Card>
                </TabsContent>
                 <TabsContent value="faculty">
                     <Card className="bg-card/60 backdrop-blur-sm mt-6">
                        <CardHeader>
                            <CardTitle>Streamlining the Classroom</CardTitle>
                            <CardDescription>Full control over your sessions with powerful analytics at your fingertips.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <RoleFeature icon={<QrCode className="h-5 w-5 text-primary" />} text="Choose from QR, Ultrasonic, or Hybrid attendance modes." />
                            <RoleFeature icon={<Users className="h-5 w-5 text-primary" />} text="Watch the live roster fill up as students check in." />
                            <RoleFeature icon={<BarChart3 className="h-5 w-5 text-primary" />} text="Analyze attendance data by class or individual student." />
                        </CardContent>
                    </Card>
                </TabsContent>
                 <TabsContent value="admin">
                     <Card className="bg-card/60 backdrop-blur-sm mt-6">
                        <CardHeader>
                            <CardTitle>Centralized Campus Management</CardTitle>
                            <CardDescription>A 30,000-foot view of your institution's attendance ecosystem.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <RoleFeature icon={<Server className="h-5 w-5 text-purple-500" />} text="Oversee all live sessions and campus-wide statistics." />
                            <RoleFeature icon={<Users className="h-5 w-5 text-purple-500" />} text="Manage all user profiles, roles, and schedules from one place." />
                            <RoleFeature icon={<ShieldCheck className="h-5 w-5 text-purple-500" />} text="Configure the anti-proxy engine and review security alerts." />
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
      </div>
    </main>
  );
}
