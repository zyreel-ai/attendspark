'use client';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { GraduationCap, Briefcase, Shield, ArrowRight, CheckCircle } from 'lucide-react';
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

const FeatureCard = ({ icon, title, points, delay }: { icon: React.ReactNode, title: string, points: string[], delay: string }) => (
    <Card className="animate-slideUpAndFade flex flex-col" style={{ animationDelay: delay }}>
        <CardHeader className="flex flex-row items-center gap-4">
            <div className="bg-primary/10 p-3 rounded-full">
                {icon}
            </div>
            <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent className="flex-grow">
            <ul className="space-y-2 text-sm text-muted-foreground">
                {points.map((point, index) => (
                    <li key={index} className="flex items-start">
                        <CheckCircle className="h-4 w-4 mr-2 mt-1 text-green-500 shrink-0" />
                        <span>{point}</span>
                    </li>
                ))}
            </ul>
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

  const studentFeatures = [
    "Mark attendance instantly via secure QR codes.",
    "Access your complete, up-to-date weekly timetable.",
    "Monitor your attendance percentage and history in real-time."
  ];

  const facultyFeatures = [
    "Generate unique, time-sensitive QR codes for each class session.",
    "Perform manual attendance entry for exceptions and records.",
    "Access detailed analytics and reports for your courses."
  ];

  const adminFeatures = [
    "Manage all user profiles, roles, and permissions centrally.",
    "Oversee and administer the entire campus-wide class schedule.",
    "Gain institutional insights with comprehensive attendance analytics."
  ];

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 overflow-hidden relative">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 w-full max-w-5xl mx-auto">
          <div className="flex flex-col items-center justify-center gap-6 text-center animate-fadeIn p-6 rounded-lg bg-card/80 backdrop-blur-sm">
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
              AttendSpark
            </h1>
            <p className="max-w-2xl text-lg text-foreground/80 animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
              The definitive platform for effortless attendance automation. Smart, simple, and secure tracking for the modern campus.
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
                points={studentFeatures}
                delay="500ms"
              />
              <FeatureCard 
                icon={<Briefcase className="h-6 w-6 text-primary" />}
                title="For Faculty"
                points={facultyFeatures}
                delay="700ms"
              />
              <FeatureCard 
                icon={<Shield className="h-6 w-6 text-primary" />}
                title="For Admins"
                points={adminFeatures}
                delay="900ms"
              />
          </div>
      </div>
    </main>
  );
}
