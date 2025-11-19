
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
  department?: string; // Add department to check for onboarding completion
}

const publicRoutes = ['/login', '/signup'];
const onboardingRoutes = ['/signup', '/onboarding', '/onboarding/details'];

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();

  const userDocRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  useEffect(() => {
    const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
    const isOnboardingRoute = onboardingRoutes.some(route => pathname.startsWith(route));
    
    if (isUserLoading || (user && isProfileLoading)) {
      return; // Wait until authentication and profile loading are complete
    }

    if (user) {
      // User is logged in
      const role = userProfile?.role;
      const isOnboarded = !!userProfile?.department;

      if (role) {
        if (isOnboarded) {
            // User is fully authenticated and onboarded.
            const dashboardPath = `/${role}/dashboard`;
            if (isPublicRoute || isOnboardingRoute) {
                router.replace(dashboardPath);
            }
            // If they are on a page for another role, redirect them to their own dashboard.
            else if (!pathname.startsWith(`/${role}`)) {
                router.replace(dashboardPath);
            }
        } else {
            // User has a role but hasn't completed onboarding details.
            if (!pathname.startsWith('/onboarding/details')) {
                router.replace('/onboarding/details');
            }
        }
      } else {
        // User is logged in but has no role (needs to do role selection).
        if (!pathname.startsWith('/signup')) {
            router.replace('/signup');
        }
      }
    } else {
      // User is not logged in.
      // If they are trying to access a protected page, redirect to login page.
      if (!isPublicRoute && !isOnboardingRoute) {
        router.replace('/login');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
  const isOnboardingRoute = onboardingRoutes.some(route => pathname.startsWith(route));

  if (isLoading && !isPublicRoute && !isOnboardingRoute) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;

    