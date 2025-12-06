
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
const registrationFlows = ['/register/student', '/register/faculty', '/register/admin', '/faculty/register/step-3'];

const rolePathMapping: { [key: string]: string } = {
    'Principal': 'principal',
    'Dean': 'dean',
    'HOD': 'hod',
    'Managing Director': 'md',
    'Professor': 'professor',
    'Accounts Clerk': 'admin', // This maps to the generic /admin for fee management
    'student': 'student',
    'faculty': 'faculty',
    'admin': 'admin', // Fallback for generic admin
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
    // If initial data is still loading, wait.
    if (isLoading) {
      return;
    }

    // Case 1: No user is authenticated.
    if (!user) {
      // If the user is trying to access a protected route, redirect them.
      if (!isPublicRoute && !isRegistering) {
        router.replace('/landing');
      }
      return;
    }

    // Case 2: User is authenticated, but their profile data is missing or incomplete.
    // This can happen during registration.
    if (!userProfile?.role) {
      if (!isRegistering) {
        // If not already in a registration flow, send them to the start.
        router.replace('/register');
      }
      return;
    }
    
    // Case 3: User is authenticated and has a complete profile.
    const { role, designation, deviceBound, department } = userProfile;
    
    // Handle student-specific onboarding (device binding).
    if (role === 'student' && !deviceBound && !isStudentOnboarding) {
        router.replace('/student/onboarding');
        return;
    }
    // Handle faculty-specific onboarding (profile completion).
    if (role === 'faculty' && !department && !pathname.startsWith('/faculty/register/step-3')) {
        router.replace('/faculty/register/step-3');
        return;
    }
    
    // Determine the user's correct path prefix based on their designation or role.
    const userKey = designation && rolePathMapping[designation] ? designation : role;
    const expectedPathPrefix = rolePathMapping[userKey];
    
    // If something is misconfigured and we can't determine a path, log out as a failsafe.
    if (!expectedPathPrefix) {
        router.replace('/login');
        return;
    }
    
    const dashboardPath = `/${expectedPathPrefix}/dashboard`;
    const currentTopLevelPath = pathname.split('/')[1];

    // If user is on a public page or in a completed onboarding flow, redirect to their dashboard.
    if (isPublicRoute || isRegistering || (isStudentOnboarding && deviceBound)) {
        router.replace(dashboardPath);
        return;
    }
    
    // If user is on a page that doesn't match their role's path prefix, redirect them.
    if (currentTopLevelPath !== expectedPathPrefix) {
        router.replace(dashboardPath);
    }

  }, [user, userProfile, isLoading, router, pathname, isPublicRoute, isRegistering, isStudentOnboarding]);

  // While loading, show a spinner on protected routes. Public routes can render immediately.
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
