'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { Skeleton } from '@/components/ui/skeleton';

export default function HomePage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading) {
      if (user) {
        // User is logged in, redirect based on role
        if (user.role) {
          router.push(`/${user.role}/dashboard`);
        } else {
          // Fallback if role is not defined, maybe to a profile setup page or a generic dashboard
           router.push('/login'); // Or a generic dashboard
        }
      } else {
        // User is not logged in, redirect to login page
        router.push('/login');
      }
    }
  }, [user, isUserLoading, router]);

  // Display a loading state while checking auth status
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="flex w-full max-w-md flex-col gap-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-12 w-full" />
        <div className="flex justify-between">
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-8 w-1/3" />
        </div>
      </div>
    </div>
  );
}
