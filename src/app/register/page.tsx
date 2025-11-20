
'use client';

import Link from 'next/link';
import { Card, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { User, Briefcase, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

const roles = [
  {
    name: 'Student',
    description: 'Join your classes and track your attendance.',
    href: '/login', // Placeholder
    icon: <User className="h-8 w-8" />,
    color: 'text-blue-600',
  },
  {
    name: 'Faculty',
    description: 'Manage classes and monitor attendance in real-time.',
    href: '/login', // Placeholder
    icon: <Briefcase className="h-8 w-8" />,
    color: 'text-green-600',
  },
  {
    name: 'Admin',
    description: 'Oversee the entire campus and manage all data.',
    href: '/login', // Placeholder
    icon: <Shield className="h-8 w-8" />,
    color: 'text-purple-600',
  },
];

const RoleCard = ({ role }: { role: typeof roles[0] }) => (
    <Link href={role.href} className="block group">
        <Card className="text-left p-6 flex flex-col gap-4 transition-all duration-300 ease-in-out hover:shadow-lg hover:scale-105 hover:-translate-y-2">
            <div className={cn("w-16 h-16 rounded-lg bg-muted flex items-center justify-center transition-all duration-300", role.color)}>
                {role.icon}
            </div>
            <div>
                <CardTitle className="text-lg">{role.name}</CardTitle>
                <CardDescription className="mt-1">{role.description}</CardDescription>
            </div>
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
