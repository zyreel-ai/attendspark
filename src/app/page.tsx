
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
}

/**
 * This is the root page of the application and acts as an intelligent router.
 * It checks the user's authentication state and role in real-time and
 * instantly redirects them to the appropriate dashboard or landing page.
 */
export default function RootRouterPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  
  const userDocRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  useEffect(() => {
    // Wait until we have a definitive auth and profile status
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    if (user && userProfile?.role) {
      // User is logged in and has a role, redirect to their dashboard
      const dashboardPath = `/${userProfile.role}/dashboard`;
      router.replace(dashboardPath);
    } else {
      // No user is logged in, or user has no role, redirect to the public landing page.
      // AuthGuard will handle cases where a logged-in user has no role (e.g., mid-registration).
      router.replace('/landing');
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router]);

  // Display a loading spinner while determining the user's destination.
  return (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}
