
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
    'Accounts Clerk': 'admin', // Accounts Clerk uses the generic /admin path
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
    const isPublic = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
    const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
    const isStudentOnboarding = pathname === '/student/onboarding';

    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    if (user && userProfile?.role) {
      if (userProfile.role === 'student' && !userProfile.deviceBound && !isStudentOnboarding) {
          router.replace('/student/onboarding');
          return;
      }
      if (userProfile.role === 'faculty' && !userProfile.department && !pathname.startsWith('/faculty/register/step-3')) {
          router.replace('/faculty/register/step-3');
          return;
      }
      
      const { role, designation } = userProfile;
      const userKey = designation && rolePathMapping[designation] ? designation : role;
      const expectedPathPrefix = rolePathMapping[userKey];
      
      if (!expectedPathPrefix) {
          router.replace('/login'); // Fallback if no path is found
          return;
      }

      const dashboardPath = `/${expectedPathPrefix}/dashboard`;
      
      const isOnboardingPage = isStudentOnboarding || pathname.startsWith('/faculty/register/step-3');
      if (isPublic || isRegistering || isOnboardingPage) {
        if (!isOnboardingPage || (isOnboardingPage && userProfile.role === 'student' && userProfile.deviceBound) || (isOnboardingPage && userProfile.role === 'faculty' && userProfile.department)) {
             router.replace(dashboardPath);
             return;
        }
      }
      
      const currentTopLevelPath = pathname.split('/')[1];
      if (currentTopLevelPath !== expectedPathPrefix) {
          router.replace(dashboardPath);
      }

    } else if (user && !userProfile) {
        if (!isRegistering) {
            router.replace('/register');
        }
    } else if (!user) {
      if (!isPublic && !isRegistering) {
        router.replace('/landing');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublic = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
  const isRegistering = registrationFlows.some(route => pathname.startsWith(route));

  if (isLoading && !isPublic && !isRegistering) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
