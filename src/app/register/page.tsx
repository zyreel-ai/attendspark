
'use client';

import Link from 'next/link';
import { User, Briefcase, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

const roles = [
  {
    name: 'I am a Student',
    description: 'Join classes and track your attendance.',
    href: '/student/register',
    icon: <User className="h-8 w-8 text-white" />,
    gradient: 'from-blue-500 to-cyan-400',
    hover: 'hover:from-blue-500 hover:to-cyan-300',
  },
  {
    name: 'I am a Faculty Member',
    description: 'Manage classes and take attendance.',
    href: '/login', // Placeholder
    icon: <Briefcase className="h-8 w-8 text-white" />,
    gradient: 'from-green-500 to-emerald-400',
    hover: 'hover:from-green-500 hover:to-emerald-300',
  },
  {
    name: 'I am an Administrator',
    description: 'Oversee the entire campus system.',
    href: '/login', // Placeholder
    icon: <Shield className="h-8 w-8 text-white" />,
    gradient: 'from-purple-600 to-violet-500',
    hover: 'hover:from-purple-600 hover:to-violet-400',
  },
];

const RoleButton = ({ role }: { role: typeof roles[0] }) => (
    <Link href={role.href} className="block group">
        <div className={cn(
            "text-left p-6 rounded-lg transition-all duration-300 ease-in-out flex items-center gap-6 text-white bg-gradient-to-r", 
            role.gradient, 
            role.hover
        )}>
            {role.icon}
            <div>
                <h3 className="text-lg font-semibold">{role.name}</h3>
                <p className="text-sm text-white/80">{role.description}</p>
            </div>
        </div>
    </Link>
)

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 p-4">
        <div className="z-10 text-center max-w-md w-full bg-card p-8 rounded-xl shadow-sm">
            <h1 className="text-3xl font-bold tracking-tight animate-slideUpAndFade">Join AttendSpark</h1>
            <p className="mt-2 text-muted-foreground animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                First, tell us who you are. Choose your role to get started.
            </p>

            <div className="space-y-4 mt-8 animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                {roles.map((role, index) => (
                    <div key={role.name} className="animate-slideUpAndFade" style={{animationDelay: `${300 + index * 150}ms`}}>
                        <RoleButton role={role} />
                    </div>
                ))}
            </div>

            <div className="mt-8 animate-slideUpAndFade" style={{animationDelay: '800ms'}}>
                <p className="text-sm text-muted-foreground">
                    Already have an account?{' '}
                    <Link href="/login" className="font-medium text-primary hover:underline underline-offset-4 transition-colors">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    </main>
  );
}

    