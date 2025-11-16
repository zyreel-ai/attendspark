'use client';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

function LandingSkeleton() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-900 text-white p-4">
      <div className="flex flex-col items-center justify-center gap-6 text-center">
        <Skeleton className="h-20 w-80 md:h-24 md:w-96 bg-gray-700" />
        <Skeleton className="h-6 w-72 bg-gray-700" />
        <Skeleton className="h-12 w-32 mt-4 bg-gray-700" />
      </div>
    </div>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading && user) {
      if (user.status === 'incomplete') {
        router.push('/onboarding/resume');
      } else if (user.role) {
        router.push(`/${user.role}/dashboard`);
      }
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || user) {
    return <LandingSkeleton />;
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-900 text-white p-4 overflow-hidden relative">
      <div className="absolute inset-0 aurora-background"></div>
      <div className="z-10 flex flex-col items-center justify-center gap-6 text-center animate-fadeIn">
        <h1 className="text-6xl md:text-8xl font-bold tracking-tight text-white animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
          AttendSpark
        </h1>
        <p className="max-w-md text-lg text-slate-300/90 animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
          Effortless Attendance Tracking for the Modern Campus.
        </p>
        <Button
          size="lg"
          variant="secondary"
          className="mt-4 animate-slideUpAndFade bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20"
          style={{ animationDelay: '300ms' }}
          onClick={() => router.push('/login')}
        >
          Let's Go
        </Button>
      </div>
    </main>
  );
}
