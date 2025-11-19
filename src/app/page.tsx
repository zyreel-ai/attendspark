
'use client';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function RootPage() {
  // This page is now only the landing page for non-authenticated users.
  // The AuthGuard component handles all redirection logic for logged-in or loading users.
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
