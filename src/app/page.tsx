'use client';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

function LandingSkeleton() {
  return (
     <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center justify-center gap-6 text-center">
        <Skeleton className="h-20 w-80 md:h-24 md:w-96" />
        <Skeleton className="h-6 w-72" />
        <Skeleton className="h-12 w-32 mt-4" />
      </div>
    </div>
  )
}

export default function LandingPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    // Only redirect when loading is done and we have a user
    if (!isUserLoading && user) {
      if (user.status === 'incomplete') {
        router.push('/onboarding/resume');
      } else if (user.role) {
        router.push(`/${user.role}/dashboard`);
      }
      // If user exists but role/status is being determined, the skeleton will show.
    }
  }, [user, isUserLoading, router]);

  // Show skeleton if we are loading, or if we have a user but are waiting for the redirect to happen.
  // This prevents the landing page from "flashing" for logged-in users.
  if (isUserLoading || user) {
    return <LandingSkeleton />;
  }

  // If loading is done and there's no user, show the actual landing page.
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 overflow-x-hidden">
      <div className="flex flex-col items-center justify-center gap-6 text-center animate-fadeIn">
        <h1 className="text-6xl md:text-8xl font-bold tracking-tight text-slate-800 shadow-lg animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
          AttendSpark
        </h1>
        <p className="max-w-md text-lg text-slate-100/90 animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
          Effortless Attendance Tracking for the Modern Campus.
        </p>
        <Button
          size="lg"
          className="mt-4 animate-slideUpAndFade"
          style={{ animationDelay: '300ms' }}
          onClick={() => router.push('/login')}
        >
          Let's Go
        </Button>
      </div>
    </div>
  );
}
