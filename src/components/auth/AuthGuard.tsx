'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
}

const publicRoutes = ['/login', '/register'];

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
    const isRegistering = pathname.startsWith('/student/register');
    
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    if (user) {
      // User is logged in
      const role = userProfile?.role;
      
      if (role) {
        // User has a role, they are fully registered.
        const dashboardPath = `/${role}/dashboard`;
        if (isPublicRoute || isRegistering) {
            router.replace(dashboardPath);
        }
        else if (!pathname.startsWith(`/${role}`)) {
            router.replace(dashboardPath);
        }
      } else {
        // User is logged in but has no role. This can happen during registration.
        if (!isRegistering) {
            // If they aren't on a registration page, send them to login
            // to restart the process cleanly.
             router.replace('/login');
        }
      }
    } else {
      // User is not logged in.
      if (!isPublicRoute && !isRegistering) {
        router.replace('/login');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
  const isRegistering = pathname.startsWith('/student/register');


  if (isLoading && !isPublicRoute && !isRegistering) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
