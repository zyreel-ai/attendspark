
'use client';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { User, Briefcase, Shield } from 'lucide-react';
import { useRouter } from 'next/navigation';

const RoleCard = ({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string; }) => (
  <Link href={href} className="block group">
    <Card className="h-full text-center hover:border-primary hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
      <CardHeader className="flex flex-col items-center gap-4">
        {icon}
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription>{description}</CardDescription>
      </CardContent>
    </Card>
  </Link>
);

export default function RegistrationRoleSelectionPage() {
    const router = useRouter();
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center text-center max-w-4xl animate-fadeIn">
        <div className="py-12">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight animate-slideUpAndFade">
            Join AttendSpark
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-lg mx-auto animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
            First, let's get to know you. Please select the role that best describes you at the institution.
          </p>
        </div>

        <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
            <RoleCard
              href="/register/student"
              icon={<User className="h-10 w-10 text-blue-500" />}
              title="Student"
              description="I am a student who needs to mark attendance for my classes."
            />
          </div>
          <div className="animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
            <RoleCard
              href="/register/faculty"
              icon={<Briefcase className="h-10 w-10 text-green-500" />}
              title="Faculty"
              description="I am a faculty member who needs to manage attendance for my classes."
            />
          </div>
          <div className="animate-slideUpAndFade" style={{ animationDelay: '400ms' }}>
            <RoleCard
              href="/register/admin"
              icon={<Shield className="h-10 w-10 text-purple-500" />}
              title="Admin"
              description="I am an administrator responsible for managing the campus system."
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
