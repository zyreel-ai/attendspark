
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
    'admin': 'admin',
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

    if (!user) {
      if (!isPublicRoute && !isRegistering) {
        router.replace('/landing');
      }
      return;
    }

    if (!userProfile?.role) {
      if (!isRegistering) {
        router.replace('/register');
      }
      return;
    }
    
    if (userProfile.role === 'student' && !userProfile.deviceBound && !isStudentOnboarding) {
        router.replace('/student/onboarding');
        return;
    }
    if (userProfile.role === 'faculty' && !userProfile.department && !pathname.startsWith('/faculty/register/step-3')) {
        router.replace('/faculty/register/step-3');
        return;
    }

    const userRoleKey = (userProfile.designation && rolePathMapping[userProfile.designation]) ? userProfile.designation : userProfile.role;
    const expectedPathSegment = rolePathMapping[userRoleKey];

    if (!expectedPathSegment) {
        router.replace('/login'); 
        return;
    }
    
    const dashboardPath = `/${expectedPathSegment}/dashboard`;
    const currentPathSegment = pathname.split('/')[1];

    const isOnboardingComplete = (userProfile.role === 'student' && userProfile.deviceBound) || (userProfile.role === 'faculty' && !!userProfile.department);
    
    if (isPublicRoute || isRegistering || (isStudentOnboarding && isOnboardingComplete)) {
        if(pathname !== dashboardPath) {
          router.replace(dashboardPath);
        }
        return;
    }
    
    if (currentPathSegment !== expectedPathSegment) {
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

    