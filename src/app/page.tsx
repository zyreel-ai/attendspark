
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
}

export default function RootPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  const userDocRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  useEffect(() => {
    const isAuthLoading = isUserLoading || (user && isProfileLoading);
    if (isAuthLoading) return;

    if (user) {
        if (userProfile?.role) {
            router.replace(`/${userProfile.role}/dashboard`);
        } else {
            // This is an edge case. If a user is created but the firestore doc fails,
            // they will be logged in but have no role.
            // The signup flow should handle this, but as a fallback, we send them to re-do role selection.
            router.replace('/signup');
        }
    }
    // If no user, they stay on the landing page, no redirect needed.
  }, [user, isUserLoading, userProfile, isProfileLoading, router]);

  if (isUserLoading || (user && isProfileLoading)) {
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
