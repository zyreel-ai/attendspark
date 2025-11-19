'use client';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
}

const unprotectedRoutes = ['/login', '/signup'];
const onboardingRoutes = ['/onboarding/role', '/onboarding/details'];

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();

  const userDocRef = useMemo(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  useEffect(() => {
    const isAuthLoading = isUserLoading || (user && isProfileLoading);
    if (isAuthLoading) return;

    const isUnprotected = unprotectedRoutes.some(route => pathname.startsWith(route));
    const isOnboarding = onboardingRoutes.some(route => pathname.startsWith(route));

    if (!user) {
      // Not logged in
      if (!isUnprotected) {
        router.replace('/login');
      }
    } else {
      // Logged in
      if (!userProfile?.role) {
        // Needs onboarding
        if (!isOnboarding) {
          router.replace('/onboarding/role');
        }
      } else {
        // Has a role, completed onboarding
        if (isUnprotected || isOnboarding) {
          router.replace(`/${userProfile.role}/dashboard`);
        }
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
