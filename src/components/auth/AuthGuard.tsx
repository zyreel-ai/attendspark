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

  const isLoading = isUserLoading || (user && isProfileLoading);
  
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
  const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
  const isStudentOnboarding = pathname === '/student/onboarding';

  useEffect(() => {
    if (isLoading) {
      return;
    }

    // SCENARIO 1: User is not authenticated.
    if (!user) {
      if (!isPublicRoute && !isRegistering) {
        router.replace('/landing');
      }
      return;
    }

    // From here, we know the user is authenticated.

    // SCENARIO 2: User is authenticated, but profile is incomplete or missing.
    if (!userProfile?.role) {
      if (!isRegistering) {
        // This user might have authenticated but never finished the registration flow.
        router.replace('/register');
      }
      return;
    }

    // From here, we know the user and userProfile exist with a role.
    const { role, designation, deviceBound, department } = userProfile;

    // SCENARIO 3: Handle mandatory onboarding steps for specific roles.
    if (role === 'student' && !deviceBound && !isStudentOnboarding) {
        router.replace('/student/onboarding');
        return;
    }
    if (role === 'faculty' && !department && !pathname.startsWith('/faculty/register/step-3')) {
        router.replace('/faculty/register/step-3');
        return;
    }

    // SCENARIO 4: Determine the user's correct dashboard path.
    const userKey = designation && rolePathMapping[designation] ? designation : role;
    const expectedPathPrefix = rolePathMapping[userKey];

    if (!expectedPathPrefix) {
        router.replace('/login'); // Failsafe if role/designation is invalid
        return;
    }
    
    const dashboardPath = `/${expectedPathPrefix}/dashboard`;
    const currentTopLevelPath = pathname.split('/')[1];

    // SCENARIO 5: User is on a page they shouldn't be on. Redirect them.
    // This includes public pages (now that they are logged in) or incorrect role pages.
    const isOnboardingComplete = (role === 'student' && deviceBound) || (role === 'faculty' && department);
    if (isPublicRoute || isRegistering || (isStudentOnboarding && isOnboardingComplete) || currentTopLevelPath !== expectedPathPrefix) {
        router.replace(dashboardPath);
    }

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
