'use client';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { GraduationCap, Briefcase, Shield, ArrowRight } from 'lucide-react';
import { Card, CardDescription, CardTitle, CardHeader, CardContent } from '@/components/ui/card';

function LandingSkeleton() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="flex flex-col items-center justify-center gap-6 text-center">
        <Skeleton className="h-20 w-80 md:h-24 md:w-96" />
        <Skeleton className="h-6 w-72" />
        <Skeleton className="h-12 w-32 mt-4" />
      </div>
    </div>
  );
}

const FeatureCard = ({ icon, title, description, delay }: { icon: React.ReactNode, title: string, description: string, delay: string }) => (
    <Card className="animate-slideUpAndFade" style={{ animationDelay: delay }}>
        <CardHeader className="flex flex-row items-center gap-4">
            <div className="bg-primary/10 p-3 rounded-full">
                {icon}
            </div>
            <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent>
            <CardDescription>{description}</CardDescription>
        </CardContent>
    </Card>
)

export default function LandingPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading && user) {
      if (user.status === 'incomplete') {
        router.push('/onboarding/resume');
      } else if (user.role) {
        router.push(`/${user.role}/dashboard`);
      } else {
        router.push('/guest/role-selection');
      }
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || user) {
    return <LandingSkeleton />;
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 overflow-hidden relative">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 w-full max-w-4xl mx-auto">
          <div className="flex flex-col items-center justify-center gap-6 text-center animate-fadeIn p-6 rounded-lg bg-card/80 backdrop-blur-sm">
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
              AttendSpark
            </h1>
            <p className="max-w-xl text-lg text-foreground/80 animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
              Effortless Attendance Tracking for the Modern Campus. Smart, simple, and secure.
            </p>
            <Button
              size="lg"
              className="mt-4 animate-slideUpAndFade shadow-lg"
              style={{ animationDelay: '300ms' }}
              onClick={() => router.push('/signup')}
            >
              Get Started <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6 mt-12">
              <FeatureCard 
                icon={<GraduationCap className="h-6 w-6 text-primary" />}
                title="For Students"
                description="Easily mark your attendance with a QR scan, view your weekly timetable, and track your attendance record in real-time."
                delay="400ms"
              />
              <FeatureCard 
                icon={<Briefcase className="h-6 w-6 text-primary" />}
                title="For Faculty"
                description="Generate secure, time-sensitive QR codes for each class, take manual attendance, and analyze statistics for your courses."
                delay="500ms"
              />
              <FeatureCard 
                icon={<Shield className="h-6 w-6 text-primary" />}
                title="For Admins"
                description="Manage users and roles, oversee the entire campus timetable, and access comprehensive analytics for institutional insights."
                delay="600ms"
              />
          </div>
      </div>
    </main>
  );
}
