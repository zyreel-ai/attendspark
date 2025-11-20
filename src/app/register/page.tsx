
'use client';

import Link from 'next/link';
import { Card, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { User, Briefcase, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

const roles = [
  {
    name: 'Student',
    description: 'Join your classes and track your attendance.',
    href: '/student/register', // Updated link
    icon: <User className="h-8 w-8 text-white" />,
    color: 'bg-blue-600',
    hover: 'hover:shadow-blue-500/20 hover:border-blue-500'
  },
  {
    name: 'Faculty',
    description: 'Manage classes and monitor attendance in real-time.',
    href: '/login', // Placeholder
    icon: <Briefcase className="h-8 w-8 text-white" />,
    color: 'bg-green-600',
    hover: 'hover:shadow-green-500/20 hover:border-green-500'
  },
  {
    name: 'Admin',
    description: 'Oversee the entire campus and manage all data.',
    href: '/login', // Placeholder
    icon: <Shield className="h-8 w-8 text-white" />,
    color: 'bg-purple-600',
    hover: 'hover:shadow-purple-500/20 hover:border-purple-500'
  },
];

const RoleCard = ({ role }: { role: typeof roles[0] }) => (
    <Link href={role.href} className="block group">
        <Card className={cn("text-left overflow-hidden transition-all duration-300 ease-in-out hover:shadow-2xl hover:scale-105 hover:-translate-y-2", role.hover)}>
            <div className={cn("p-6 flex items-center gap-4", role.color)}>
                 {role.icon}
                <CardTitle className="text-lg text-white">{role.name}</CardTitle>
            </div>
            <CardContent className="p-6 pt-4">
                <CardDescription>{role.description}</CardDescription>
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
