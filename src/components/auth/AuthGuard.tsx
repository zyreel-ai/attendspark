
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
  deviceBound?: boolean;
}

const publicRoutes = ['/login', '/register', '/'];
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
    const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));
    const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
    const isStudentOnboarding = pathname.startsWith('/student/onboarding');
    
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    if (user) {
      const role = userProfile?.role;
      
      if (role) {
        const dashboardPath = `/${role}/dashboard`;

        // Special onboarding check for students
        if (role === 'student' && !userProfile.deviceBound && !isStudentOnboarding) {
            router.replace('/student/onboarding');
            return;
        }
        
        if (isPublicRoute || isRegistering || (isStudentOnboarding && userProfile.deviceBound)) {
            router.replace(dashboardPath);
        }
        else if (!pathname.startsWith(`/${role}`)) {
            router.replace(dashboardPath);
        }
      } else {
        if (!isRegistering && !isPublicRoute) {
             router.replace('/register');
        }
      }
    } else {
      if (!isPublicRoute && !isRegistering) {
        router.replace('/login');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));
  const isRegistering = registrationFlows.some(route => pathname.startsWith(route));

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
