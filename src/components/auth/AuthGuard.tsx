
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

const publicRoutes = ['/login', '/register', '/'];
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
    const isPublicRoute = publicRoutes.some(route => route === pathname || (route !== '/' && pathname.startsWith(route)));
    const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
    const isOnboarding = onBoardingFlows.some(route => pathname.startsWith(route));

    // CRITICAL FIX: Only run redirection logic when all loading is complete
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    // All data is loaded, now we can safely redirect.
    if (user && userProfile?.role) {
      const role = userProfile.role;
      const dashboardPath = `/${role}/dashboard`;

      // Student Onboarding: Check for device binding.
      if (role === 'student' && !userProfile.deviceBound) {
        if (!isOnboarding) {
          router.replace('/student/onboarding');
        }
        return; // Halt further logic while they are in onboarding
      }
       // Faculty Onboarding: Check for profile completion.
      if (role === 'faculty' && !userProfile.department) { // 'department' is a proxy for profile completion
        if (!pathname.startsWith('/faculty/register/step-3')) {
          router.replace('/faculty/register/step-3');
        }
        return;
      }
      
      // If the user is on a public page, registration, or onboarding, redirect to their proper dashboard.
      if (isPublicRoute || isRegistering || isOnboarding) {
        router.replace(dashboardPath);
        return;
      }
      
      // If the user is on a path that doesn't match their role, redirect them.
      if (!pathname.startsWith(`/${role}`)) {
        router.replace(dashboardPath);
        return;
      }
    } else if (user && !userProfile?.role) {
      // User is authenticated but has no role in Firestore (e.g., mid-registration).
      // Allow them to be on registration/onboarding pages, otherwise send to root/register selection.
      if (!isRegistering && !isOnboarding) {
        router.replace('/register');
      }
    } else { // No user is logged in
      // If not on a public or registration page, redirect to login.
      if (!isPublicRoute && !isRegistering) {
        router.replace('/login');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublicRoute = publicRoutes.some(route => route === pathname || (route !== '/' && pathname.startsWith(route)));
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
