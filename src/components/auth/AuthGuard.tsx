
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
  department?: string; // Add department to check for onboarding completion
}

const publicRoutes = ['/login', '/signup'];
const onboardingRoutes = ['/signup', '/onboarding', '/onboarding/details', '/student/onboarding'];

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();
  const [isDeviceBound, setIsDeviceBound] = useState<boolean | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
        const boundStatus = localStorage.getItem('deviceBound');
        setIsDeviceBound(boundStatus === 'true');
    }
  }, [pathname]);

  const userDocRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  useEffect(() => {
    const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
    const isOnboardingRoute = onboardingRoutes.some(route => pathname.startsWith(route));
    
    // Wait until auth, profile, and device binding status are all resolved
    if (isUserLoading || (user && isProfileLoading) || isDeviceBound === null) {
      return; 
    }

    if (user) {
      // User is logged in
      const role = userProfile?.role;
      const hasProfileDetails = !!userProfile?.department;

      if (role) {
         if (hasProfileDetails) {
            // Student-specific check for device binding
            if (role === 'student' && !isDeviceBound) {
                if (!pathname.startsWith('/student/onboarding')) {
                    router.replace('/student/onboarding');
                }
                return;
            }
            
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
            // User has a role but hasn't completed profile details.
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
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname, isDeviceBound]);

  const isLoading = isUserLoading || (user && isProfileLoading) || isDeviceBound === null;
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
