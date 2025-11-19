
'use client';
import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function RootPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    // If a user is logged in, AuthGuard will handle redirection.
    // This page is only for non-authenticated users.
    if (!isUserLoading && user) {
        // This might flash briefly before AuthGuard takes over, but it's a fallback.
        router.replace(`/${user.photoURL || 'student'}/dashboard`);
    }
  }, [user, isUserLoading, router]);

  // Show a spinner while checking auth state, so the landing page doesn't flash for logged-in users.
  if (isUserLoading || user) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <LoadingSpinner />
        </div>
      );
  }

  // Landing Page UI for non-authenticated users
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center text-center max-w-2xl animate-fadeIn">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight">
          Welcome to <span className="text-primary">AttendSpark</span>
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted-foreground">
          The future of attendance management is here. Effortless, secure, and real-time tracking for modern educational institutions.
        </p>
        <div className="mt-10 flex items-center justify-center gap-x-6">
          <Link href="/login" passHref>
            <Button size="lg">Get Started</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
