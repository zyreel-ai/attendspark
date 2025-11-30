
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
  deviceBound?: boolean;
}

const publicRoutes = ['/login', '/register', '/landing', '/'];
const registrationFlows = ['/register/student', '/register/faculty', '/register/admin'];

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
    const isPublicRoute = publicRoutes.some(route => pathname === route || (route !== '/' && pathname.startsWith(route)));
    const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
    const isStudentOnboarding = pathname.startsWith('/student/onboarding');

    // Wait until all authentication and profile loading is complete
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    if (user && userProfile?.role) {
      const role = userProfile.role;
      const dashboardPath = `/${role}/dashboard`;

      // Student Onboarding: Check for device binding.
      if (role === 'student' && userProfile.deviceBound === false) {
        if (!isStudentOnboarding) {
          router.replace('/student/onboarding');
        }
        return; // Halt further logic while they are in onboarding
      }
      
      // If the user is on a public page, registration, or onboarding, redirect to their proper dashboard.
      if (isPublicRoute || isRegistering || isStudentOnboarding) {
        router.replace(dashboardPath);
        return;
      }
      
      // If the user is on a path that doesn't match their role, redirect them.
      if (!pathname.startsWith(`/${role}`)) {
        router.replace(dashboardPath);
        return;
      }
    } else if (user && !isProfileLoading && !userProfile) {
      // User is authenticated but has no profile doc in Firestore (e.g., mid-registration).
      // Allow them to be on registration pages, otherwise send to root/register selection.
      if (!isRegistering) {
        router.replace('/register');
      }
    } else if (!user) { // No user is logged in
      // If not on a public or registration page, redirect to login.
      if (!isPublicRoute && !isRegistering) {
        router.replace('/login');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublicRoute = publicRoutes.some(route => pathname === route || (route !== '/' && pathname.startsWith(route)));
  const isRegistering = registrationFlows.some(route => pathname.startsWith(route));

  // Show a loading spinner only on protected routes while we verify auth.
  if (isLoading && !isPublicRoute && !isRegistering) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  // Render children immediately for public/registration routes, or once loading is complete for protected routes.
  return <>{children}</>;
};

export default AuthGuard;

    