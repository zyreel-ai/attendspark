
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
const registrationFlows = ['/student/register', '/faculty/register', '/admin/register'];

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
    const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
    
    // While initial user object or profile is loading, do nothing.
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    if (user) {
      // User is authenticated.
      const role = userProfile?.role;
      
      if (role) {
        // User has a role, they are fully registered and onboarded.
        const dashboardPath = `/${role}/dashboard`;
        
        // If they are on a public page or a registration page, redirect to their dashboard.
        if (isPublicRoute || isRegistering) {
            router.replace(dashboardPath);
        }
        // If they are on a page for a different role, redirect to their own dashboard.
        else if (!pathname.startsWith(`/${role}`)) {
            router.replace(dashboardPath);
        }
      } else {
        // User is logged in but has no role. This means they are in the middle of registration.
        // Allow them to be on the registration pages.
        if (!isRegistering && !isPublicRoute) {
            // If they somehow navigate away from registration, send them back to the main role selection.
             router.replace('/register');
        }
      }
    } else {
      // User is not logged in.
      if (!isPublicRoute && !isRegistering) {
        // If the route is protected, redirect to login.
        router.replace('/login');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
  const isRegistering = registrationFlows.some(route => pathname.startsWith(route));

  // Show a loading spinner only on protected pages while we verify auth.
  if (isLoading && !isPublicRoute && !isRegistering) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  // Render the children (the page)
  return <>{children}</>;
};

export default AuthGuard;
