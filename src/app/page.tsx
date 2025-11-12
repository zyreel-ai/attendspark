'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function WelcomePage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user) {
      switch (user.role) {
        case 'student':
          router.push('/student/dashboard');
          break;
        case 'faculty':
          router.push('/faculty/dashboard');
          break;
        case 'fee-management':
          router.push('/fee-management/dashboard');
          break;
        case 'admin':
          router.push('/admin/dashboard');
          break;
        default:
          // Stay on the welcome page if role is unknown
          break;
      }
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight">AttendSpark</h1>
        <p className="text-muted-foreground">
          The smart attendance management system.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <PortalCard
          title="Student Portal"
          description="Access your courses and track attendance."
          href="/student/login"
          buttonText="Go to Student Login"
        />
        <PortalCard
          title="Faculty Portal"
          description="Manage your courses and take attendance."
          href="/faculty/login"
          buttonText="Go to Faculty Login"
        />
        <PortalCard
          title="Fee Management Portal"
          description="Oversee fee structures and payments."
          href="/fee-management/login"
          buttonText="Go to Fee Login"
        />
        <PortalCard
          title="Admin Portal"
          description="Manage the entire system and user roles."
          href="/admin/login"
          buttonText="Go to Admin Login"
        />
      </div>
    </main>
  );
}

interface PortalCardProps {
  title: string;
  description: string;
  href: string;
  buttonText: string;
}

function PortalCard({ title, description, href, buttonText }: PortalCardProps) {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Link href={href} passHref>
          <Button className="w-full">{buttonText}</Button>
        </Link>
      </CardContent>
    </Card>
  );
}
