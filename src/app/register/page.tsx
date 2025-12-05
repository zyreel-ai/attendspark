
'use client';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { User, Briefcase, Shield, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

const RoleCard = ({ href, icon, title, colorClass }: { href: string; icon: React.ReactNode; title: string; colorClass: string; }) => (
  <Link href={href} className="block group">
    <Card className={cn("overflow-hidden transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg", `hover:shadow-${colorClass}-500/20`)}>
        <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-4">
                <div className={cn("p-3 rounded-lg", `bg-${colorClass}-100 text-${colorClass}-600`)}>
                    {icon}
                </div>
                <CardTitle className="text-xl">{title}</CardTitle>
            </div>
            <ArrowRight className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
        </div>
    </Card>
  </Link>
);

export default function RegistrationRoleSelectionPage() {
    const router = useRouter();
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center text-center max-w-2xl w-full animate-fadeIn">
        <div className="py-12">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight animate-slideUpAndFade">
            Join AttendSpark
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-lg mx-auto animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
            First, let's get to know you. Please select the role that best describes you at the institution.
          </p>
        </div>

        <div className="w-full max-w-md mx-auto space-y-4">
          <div className="animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
            <RoleCard
              href="/register/student"
              icon={<User className="h-8 w-8" />}
              title="Student"
              colorClass="blue"
            />
          </div>
          <div className="animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
            <RoleCard
              href="/register/faculty"
              icon={<Briefcase className="h-8 w-8" />}
              title="Faculty"
              colorClass="green"
            />
          </div>
          <div className="animate-slideUpAndFade" style={{ animationDelay: '400ms' }}>
            <RoleCard
              href="/register/admin"
              icon={<Shield className="h-8 w-8" />}
              title="Admin"
              colorClass="purple"
            />
          </div>
        </div>
         <p className="mt-12 text-sm text-muted-foreground animate-fadeIn" style={{ animationDelay: '500ms' }}>
            Already have an account?{' '}
            <Link href="/login" className="underline font-semibold hover:text-primary">
                Log In Now
            </Link>
        </p>
      </div>
    </main>
  );
}
