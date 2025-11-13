'use client';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function LandingPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading && user && user.role) {
      router.push(`/${user.role}/dashboard`);
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center justify-center gap-6 text-center animate-fadeIn">
        <h1 className="text-6xl md:text-8xl font-bold tracking-tight text-slate-800 shadow-lg animate-slideUpAndFade" style={{ animationDelay: '100ms' }}>
          AttendSpark
        </h1>
        <p className="max-w-md text-lg text-white/80 animate-slideUpAndFade" style={{ animationDelay: '200ms' }}>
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
