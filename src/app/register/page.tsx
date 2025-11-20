
'use client';

import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { ArrowRight, User, Briefcase, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

const roles = [
  {
    name: 'Student',
    description: 'Join your classes and track your attendance.',
    href: '/login', // Placeholder until signup pages are re-created
    icon: <User className="h-10 w-10" />,
    color: 'hover:border-blue-500/50 hover:shadow-blue-500/10 text-blue-600',
  },
  {
    name: 'Faculty',
    description: 'Manage classes and monitor attendance in real-time.',
    href: '/login', // Placeholder
    icon: <Briefcase className="h-10 w-10" />,
    color: 'hover:border-green-500/50 hover:shadow-green-500/10 text-green-600',
  },
  {
    name: 'Admin',
    description: 'Oversee the entire campus and manage all data.',
    href: '/login', // Placeholder
    icon: <Shield className="h-10 w-10" />,
    color: 'hover:border-purple-500/50 hover:shadow-purple-500/10 text-purple-600',
  },
];

const RoleCard = ({ role }: { role: typeof roles[0] }) => (
    <Link href={role.href} className="block group">
        <Card className={cn("text-center transition-all duration-300 ease-in-out shadow-md hover:shadow-xl", role.color)}>
            <CardHeader>
                <div className={cn("w-20 h-20 rounded-full bg-muted/60 mx-auto flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:bg-card", role.color)}>
                    {role.icon}
                </div>
            </CardHeader>
            <CardContent>
                <CardTitle>{role.name}</CardTitle>
                <CardDescription className="mt-2">{role.description}</CardDescription>
                 <div className="flex items-center justify-center mt-6 text-sm font-semibold text-muted-foreground group-hover:text-primary transition-colors">
                    Continue <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
            </CardContent>
        </Card>
    </Link>
)

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
        <div className="absolute inset-0 aurora-background"></div>
        <div className="z-10 text-center max-w-4xl w-full">
            <h1 className="text-4xl font-bold tracking-tight animate-slideUpAndFade">Join AttendSpark</h1>
            <p className="mt-4 text-lg text-muted-foreground animate-slideUpAndFade" style={{animationDelay: '100ms'}}>Select your role to get started with the platform.</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12 animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                {roles.map((role, index) => (
                    <div key={role.name} className="animate-slideUpAndFade" style={{animationDelay: `${300 + index * 150}ms`}}>
                        <RoleCard role={role} />
                    </div>
                ))}
            </div>

            <div className="mt-12 animate-slideUpAndFade" style={{animationDelay: '800ms'}}>
                <Link href="/login" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    Already have an account? Sign In
                </Link>
            </div>
        </div>
    </main>
  );
}


