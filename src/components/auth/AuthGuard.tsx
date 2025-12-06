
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
    'Accounts Clerk': 'admin',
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

  useEffect(() => {
    // Determine if the current route is public or part of the registration flow.
    const isPublic = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
    const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
    const isStudentOnboarding = pathname === '/student/onboarding';

    // If we're still waiting for user or profile data, do nothing yet.
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    // Case 1: User is logged in and has a profile with a role.
    if (user && userProfile?.role) {
      // Handle student-specific onboarding (device binding).
      if (userProfile.role === 'student' && !userProfile.deviceBound && !isStudentOnboarding) {
          router.replace('/student/onboarding');
          return;
      }
      // Handle faculty-specific onboarding (profile completion).
      if (userProfile.role === 'faculty' && !userProfile.department && !pathname.startsWith('/faculty/register/step-3')) {
          router.replace('/faculty/register/step-3');
          return;
      }
      
      const { role, designation } = userProfile;
      // Determine the correct URL prefix based on designation first, then role.
      const userKey = designation && rolePathMapping[designation] ? designation : role;
      const expectedPathPrefix = rolePathMapping[userKey];
      
      // If a path isn't defined for their role, send them to login as a failsafe.
      if (!expectedPathPrefix) {
          router.replace('/login');
          return;
      }

      const dashboardPath = `/${expectedPathPrefix}/dashboard`;
      
      // If user is on a public/registration page but should be on their dashboard, redirect them.
      if (isPublic || isRegistering || isStudentOnboarding) {
        // This check handles the case where they just finished onboarding.
        if (!isStudentOnboarding || (isStudentOnboarding && userProfile.deviceBound)) {
             router.replace(dashboardPath);
             return;
        }
      }
      
      // If user is on a page that doesn't match their role's path prefix, redirect them.
      const currentTopLevelPath = pathname.split('/')[1];
      if (currentTopLevelPath !== expectedPathPrefix) {
          router.replace(dashboardPath);
      }
      return; // User is authenticated and on a valid page for their role.
    }
    
    // Case 2: User is authenticated but has no profile data (mid-registration).
    if (user && !userProfile) {
        if (!isRegistering) {
            router.replace('/register');
        }
        return;
    }

    // Case 3: No user is authenticated.
    if (!user) {
      if (!isPublic && !isRegistering) {
        router.replace('/landing');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublic = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
  const isRegistering = registrationFlows.some(route => pathname.startsWith(route));

  // Show a loading spinner on protected routes while we verify authentication.
  if (isLoading && !isPublic && !isRegistering) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  // Render the requested page.
  return <>{children}</>;
};

export default AuthGuard;

