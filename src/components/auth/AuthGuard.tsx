'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
  designation?: 'Principal' | 'Dean' | 'HOD' | 'Managing Director' | 'Professor' | 'Accounts Clerk';
  deviceBound?: boolean;
  department?: string;
}

const publicRoutes = ['/login', '/register', '/landing'];
const registrationFlows = ['/register/student', '/register/faculty', '/register/admin', '/faculty/register/step-3', '/register/admin/principal', '/register/admin/dean', '/register/admin/hod', '/register/admin/managing-director'];

// This mapping is the single source of truth for routing.
// It prioritizes the specific 'designation' over the generic 'role'.
const rolePathMapping: { [key: string]: string } = {
    'Principal': 'principal',
    'Dean': 'dean',
    'HOD': 'hod',
    'Managing Director': 'md',
    'Professor': 'professor',
    'Accounts Clerk': 'admin', // Accounts Clerk uses the generic /admin path
    'student': 'student',
    'faculty': 'faculty',
    'admin': 'admin', // Fallback for any other admin without a specific designation
};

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

  const isLoading = isUserLoading || (user && isProfileLoading);
  
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
  const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
  const isStudentOnboarding = pathname === '/student/onboarding';

  useEffect(() => {
    if (isLoading) {
      return; // Wait until all auth and profile data is loaded
    }

    // SCENARIO 1: User is NOT authenticated.
    if (!user) {
      if (!isPublicRoute && !isRegistering) {
        // If they are on a protected page, redirect to landing.
        router.replace('/landing');
      }
      // Otherwise, allow them to stay on public/registration pages.
      return;
    }

    // From here, we know the user IS authenticated.

    // SCENARIO 2: User is authenticated but profile is incomplete (no role).
    // This can happen mid-registration.
    if (!userProfile?.role) {
      if (!isRegistering) {
        // Force them back to the start of the registration flow.
        router.replace('/register');
      }
      // Allow them to stay on any registration page.
      return;
    }
    
    // From here, we have an authenticated user with a profile and role.

    // SCENARIO 3: Handle mandatory post-registration steps.
    if (userProfile.role === 'student' && !userProfile.deviceBound && !isStudentOnboarding) {
        router.replace('/student/onboarding');
        return;
    }
    if (userProfile.role === 'faculty' && !userProfile.department && !pathname.startsWith('/faculty/register/step-3')) {
        router.replace('/faculty/register/step-3');
        return;
    }

    // SCENARIO 4: Determine the correct dashboard path for the user.
    // The key is the user's specific designation if it exists, otherwise their general role.
    const userRoleKey = (userProfile.designation && rolePathMapping[userProfile.designation]) ? userProfile.designation : userProfile.role;
    const expectedPathSegment = rolePathMapping[userRoleKey];

    if (!expectedPathSegment) {
        // Failsafe: if the role/designation is invalid, log out or redirect to an error page.
        router.replace('/login'); 
        return;
    }
    
    const dashboardPath = `/${expectedPathSegment}/dashboard`;
    const currentPathSegment = pathname.split('/')[1];

    // SCENARIO 5: User is on a page they shouldn't be on.
    // This includes public pages (now that they are logged in) or pages for a different role.
    // Redirect them to their correct dashboard.
    const isOnboardingComplete = (userProfile.role === 'student' && userProfile.deviceBound) || (userProfile.role === 'faculty' && !!userProfile.department);
    
    // If user is on a public page, registration page, or an onboarding page they've already completed
    if (isPublicRoute || isRegistering || (isStudentOnboarding && isOnboardingComplete) || currentPathSegment !== expectedPathSegment) {
        if(pathname !== dashboardPath) {
          router.replace(dashboardPath);
        }
    }
    // If they are already on the correct path segment, allow them to stay.

  }, [user, userProfile, isLoading, router, pathname, isPublicRoute, isRegistering, isStudentOnboarding]);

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
