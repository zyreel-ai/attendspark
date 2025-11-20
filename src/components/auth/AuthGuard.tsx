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
        // A user might have an account but not have completed onboarding.
        // Since onboarding is removed, we just need to check for a role and redirect.
        
        // User is fully authenticated and onboarded.
        const dashboardPath = `/${role}/dashboard`;
        if (isPublicRoute) {
            router.replace(dashboardPath);
        }
        // If they are on a page for another role, redirect them to their own dashboard.
        else if (!pathname.startsWith(`/${role}`)) {
            router.replace(dashboardPath);
        }
      } else {
        // User is logged in but has no role. This is an invalid state without signup.
        // Redirect to login.
        router.replace('/login');
      }
    } else {
      // User is not logged in.
      if (!isPublicRoute) {
        router.replace('/login');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';

  if (isLoading && !isPublicRoute) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
