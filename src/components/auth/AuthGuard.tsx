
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

const publicRoutes = ['/login', '/register', '/landing'];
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
    // 1. Exit early if auth or profile data is still loading.
    // This is the core of the fix: wait for both auth and profile to settle.
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    const isPublic = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
    const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
    const isStudentOnboarding = pathname.startsWith('/student/onboarding');

    // 2. Handle Authenticated Users
    if (user) {
      // 2a. User has a role, they are fully registered.
      if (userProfile?.role) {
        const role = userProfile.role;
        const dashboardPath = `/${role}/dashboard`;

        // Special case: Student must bind their device.
        if (role === 'student' && userProfile.deviceBound === false) {
          if (!isStudentOnboarding) {
            router.replace('/student/onboarding');
          }
          return; // Stay on onboarding until complete.
        }
        
        // If user is on a public page, registration, or onboarding, redirect to their dashboard.
        if (isPublic || isRegistering || isStudentOnboarding) {
          router.replace(dashboardPath);
          return;
        }
      
        // If user is on a path that doesn't match their role, redirect them.
        if (!pathname.startsWith(`/${role}`)) {
          router.replace(dashboardPath);
          return;
        }
      } 
      // 2b. User is authenticated but has no profile/role (mid-registration).
      else {
        // Allow them to be on registration pages, otherwise redirect to start registration.
        if (!pathname.startsWith('/register')) {
          router.replace('/register');
        }
      }
    } 
    // 3. Handle Unauthenticated Users
    else {
      // If the user is not logged in and not on a public/registration page, send them to the landing page.
      if (!isPublic && !isRegistering) {
        router.replace('/landing');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublicOrRegister = publicRoutes.some(route => pathname.startsWith(route)) || registrationFlows.some(route => pathname.startsWith(route)) || pathname === '/';


  // Show a loading spinner only on protected routes while we verify auth state.
  if (isLoading && !isPublicOrRegister) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  // Render children immediately for public routes or once loading is complete for protected routes.
  return <>{children}</>;
};

export default AuthGuard;
