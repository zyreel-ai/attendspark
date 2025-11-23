
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
  deviceBound?: boolean;
  department?: string; // Used to check if faculty profile is complete
}

const publicRoutes = ['/login', '/register', '/landing'];
const registrationFlows = ['/student/register', '/faculty/register', '/admin/register'];
const onBoardingFlows = ['/student/onboarding'];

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
    const isOnboarding = onBoardingFlows.some(route => pathname.startsWith(route));

    // Do not run redirection logic until all loading is fully complete.
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    // Logic for a fully authenticated and profiled user.
    if (user && userProfile?.role) {
      const role = userProfile.role;
      const dashboardPath = `/${role}/dashboard`;

      // Student Onboarding Check
      if (role === 'student' && !userProfile.deviceBound) {
        if (!isOnboarding) {
          router.replace('/student/onboarding');
        }
        return; // Halt further logic while in student onboarding.
      }
      
      // Faculty Onboarding Check
      if (role === 'faculty' && !userProfile.department) { 
        // This faculty user is authenticated but hasn't completed step 3.
        if (!pathname.startsWith('/faculty/register/step-3')) {
          router.replace('/faculty/register/step-3');
        }
        return; // Halt further logic while in faculty onboarding.
      }
      
      // If user is on a public page or completed onboarding, redirect to their dashboard.
      if (isPublicRoute || isOnboarding || (isRegistering && role)) {
        router.replace(dashboardPath);
        return;
      }
      
      // If user is on a path that doesn't match their role, redirect.
      if (!pathname.startsWith(`/${role}`)) {
        router.replace(dashboardPath);
        return;
      }
    } else if (user && !isProfileLoading && !userProfile) {
      // User is authenticated but has no role document yet (mid-registration).
      // Allow them to be on registration/onboarding, otherwise send to role selection.
      if (!isRegistering && !isOnboarding) {
        router.replace('/register');
      }
    } else if (!user) {
      // No user is logged in.
      // If not on a public or registration page, and not on root, redirect to landing page.
      if (!isPublicRoute && !isRegistering && pathname !== '/') {
        router.replace('/landing');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  // Determine if we should show a loading spinner.
  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));
  const isRegistering = registrationFlows.some(route => pathname.startsWith(route));

  // Show a full-page loader for non-public/non-registration routes while authenticating.
  if (isLoading && !isPublicRoute && !isRegistering && pathname !== '/') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
