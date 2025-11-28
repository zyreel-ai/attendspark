
'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { User, Briefcase, Shield } from 'lucide-react';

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

export default function RoleSelectionPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center text-center max-w-4xl animate-fadeIn">
        <div className="py-12">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight animate-slideUpAndFade">
            Select Your Role
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-lg mx-auto animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
            Choose your dashboard view to explore the features of AttendSpark.
          </p>
        </div>

        <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
            <RoleCard
              href="/student/dashboard"
              icon={<User className="h-10 w-10 text-blue-500" />}
              title="Student"
              description="View your timetable, mark attendance, and track your progress."
            />
          </div>
          <div className="animate-slideUpAndFade" style={{ animationDelay: '300ms' }}>
            <RoleCard
              href="/faculty/dashboard"
              icon={<Briefcase className="h-10 w-10 text-green-500" />}
              title="Faculty"
              description="Manage your classes, start sessions, and view analytics."
            />
          </div>
          <div className="animate-slideUpAndFade" style={{ animationDelay: '400ms' }}>
            <RoleCard
              href="/admin/dashboard"
              icon={<Shield className="h-10 w-10 text-purple-500" />}
              title="Admin"
              description="Oversee the entire system, manage users, and monitor security."
            />
          </div>
        </div>
      </div>
    </main>
  );
}
