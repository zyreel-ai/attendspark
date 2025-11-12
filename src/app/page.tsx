'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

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
        case 'admin':
          router.push('/admin/dashboard');
          break;
        default:
          break;
      }
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight">AttendSpark</h1>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <PortalCard
          title="Student Portal"
          href="/student/login"
          buttonText="Go to Student Login"
        />
        <PortalCard
          title="Faculty Portal"
          href="/faculty/login"
          buttonText="Go to Faculty Login"
        />
        <PortalCard
          title="Admin Portal"
          href="/admin/login"
          buttonText="Go to Admin Login"
        />
      </div>
    </main>
  );
}

interface PortalCardProps {
  title: string;
  href: string;
  buttonText: string;
}

function PortalCard({ title, href, buttonText }: PortalCardProps) {
  return (
    <Card className="w-full max-w-sm shadow-md">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <Link href={href} passHref>
          <Button className="w-full">{buttonText}</Button>
        </Link>
      </CardContent>
    </Card>
  );
}
