'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
  designation?: 'Principal' | 'Dean' | 'HOD' | 'Managing Director' | 'Professor' | 'Associate Professor' | 'Assistant Professor' | 'Lecturer' | 'Class Incharge' | 'Accounts Clerk';
  deviceBound?: boolean;
  department?: string; // Used to check if faculty profile is complete
}

const publicRoutes = ['/login', '/register', '/landing'];
const registrationFlows = ['/register/student', '/register/faculty', '/register/admin'];

// Maps designations and roles to their top-level URL paths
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
    const isPublic = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
    const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
    const isStudentOnboarding = pathname.startsWith('/student/onboarding');
    const isFacultyOnboarding = pathname.startsWith('/faculty/register/step-3');

    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    if (user && userProfile?.role) {
      if (userProfile.role === 'student' && !userProfile.deviceBound && !isStudentOnboarding) {
          router.replace('/student/onboarding');
          return;
      }
      if (userProfile.role === 'faculty' && !userProfile.department && !isFacultyOnboarding) {
          router.replace('/faculty/register/step-3');
          return;
      }
      
      const { role, designation } = userProfile;
      const userKey = designation && rolePathMapping[designation] ? designation : role;
      const expectedPath = rolePathMapping[userKey];
      
      if (!expectedPath) {
          router.replace('/login');
          return;
      }

      const dashboardPath = `/${expectedPath}/dashboard`;
      
      const isOnboardingPage = isStudentOnboarding || isFacultyOnboarding;
      if (isPublic || isRegistering || isOnboardingPage) {
        router.replace(dashboardPath);
        return;
      }
      
      const currentTopLevelPath = pathname.split('/')[1];

      if (currentTopLevelPath === 'chat') {
        return; 
      }
      
      if (currentTopLevelPath !== expectedPath) {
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
