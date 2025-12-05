'use client';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, School, Users, Landmark } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Briefcase } from 'lucide-react';

const RoleCard = ({ href, icon, title, description, colorClass }: { href: string; icon: React.ReactNode; title: string; description: string; colorClass: string; }) => (
  <Link href={href} className="block group">
    <Card className={cn("overflow-hidden transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg", `hover:shadow-${colorClass}-500/20`)}>
        <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-4">
                <div className={cn("p-3 rounded-lg", `bg-${colorClass}-100 text-${colorClass}-600`)}>
                    {icon}
                </div>
                <div>
                    <CardTitle className="text-xl">{title}</CardTitle>
                    <p className="text-sm text-muted-foreground">{description}</p>
                </div>
            </div>
            <ArrowRight className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
        </div>
    </Card>
  </Link>
);

export default function AdminRoleSelectionPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center text-center max-w-2xl w-full animate-fadeIn">
        <div className="py-12">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight animate-slideUpAndFade">
            Register as an Administrator
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-lg mx-auto animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
            Please select your specific role within the institution's administration.
          </p>
        </div>

        <div className="w-full max-w-lg mx-auto space-y-4">
          <div className="animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
            <RoleCard
              href="/register/admin/principal"
              icon={<School className="h-8 w-8" />}
              title="Principal"
              description="Head of the Institution"
              colorClass="purple"
            />
          </div>
           <div className="animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
            <RoleCard
              href="/register/admin/dean"
              icon={<Briefcase className="h-8 w-8" />}
              title="Dean"
              description="Academic / Administrative Supervisor"
              colorClass="blue"
            />
          </div>
          <div className="animate-slideUpAndFade" style={{ animationDelay: '400ms' }}>
            <RoleCard
              href="/register/admin/hod"
              icon={<Users className="h-8 w-8" />}
              title="HOD"
              description="Head of Department"
              colorClass="green"
            />
          </div>
           <div className="animate-slideUpAndFade" style={{ animationDelay: '500ms' }}>
            <RoleCard
              href="/register/admin/managing-director"
              icon={<Landmark className="h-8 w-8" />}
              title="Managing Director"
              description="Management / Trust Authority"
              colorClass="yellow"
            />
          </div>
        </div>
         <p className="mt-12 text-sm text-muted-foreground animate-fadeIn" style={{ animationDelay: '600ms' }}>
            Chosen the wrong role?{' '}
            <Link href="/register" className="underline font-semibold hover:text-primary">
                Go Back
            </Link>
        </p>
      </div>
    </main>
  );
}
