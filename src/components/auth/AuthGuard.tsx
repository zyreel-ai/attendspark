
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
  // Step 2 Fields
  dateOfBirth?: string; 
  // Step 3 Fields
  department?: string; 
  // Step 4 Fields
  deviceBound?: boolean;
}

const publicRoutes = ['/login', '/signup'];
const onboardingRoutes = ['/signup', '/onboarding/personal-details', '/onboarding/role-details', '/onboarding/security'];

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
      return; 
    }

    if (user) {
      // User is logged in
      const role = userProfile?.role;
      const hasPersonalDetails = !!userProfile?.dateOfBirth;
      const hasRoleDetails = !!userProfile?.department;
      const hasBoundDevice = !!userProfile?.deviceBound;

      if (role) {
         if (!hasPersonalDetails) {
            if (pathname !== '/onboarding/personal-details') {
                router.replace('/onboarding/personal-details');
            }
            return;
         }
         if (!hasRoleDetails) {
             if (pathname !== '/onboarding/role-details') {
                router.replace('/onboarding/role-details');
            }
            return;
         }
         if (!hasBoundDevice) {
             if (pathname !== '/onboarding/security') {
                router.replace('/onboarding/security');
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
        // User is logged in but has no role (needs to do role selection).
        if (!pathname.startsWith('/signup')) {
            router.replace('/signup');
        }
      }
    } else {
      // User is not logged in.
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

