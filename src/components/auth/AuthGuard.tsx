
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
const onboardingFlows = ['/student/onboarding'];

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

const dashboardPaths: { [key: string]: string } = {
    'principal': '/principal/dashboard',
    'dean': '/dean/dashboard',
    'hod': '/hod/dashboard',
    'md': '/md/dashboard',
    'professor': '/professor/dashboard',
    'admin': '/admin/dashboard',
    'student': '/student/home',
    'faculty': '/faculty/dashboard',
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
  const isOnboarding = onboardingFlows.some(route => pathname.startsWith(route));

  useEffect(() => {
    if (isLoading) {
      return; 
    }

    // 1. Handle unauthenticated users
    if (!user) {
      if (!isPublicRoute && !isRegistering) {
        router.replace('/landing');
      }
      return;
    }

    // 2. Handle users with incomplete profiles (missing role)
    if (!userProfile?.role) {
      if (!isRegistering) {
        // This might happen if doc creation fails. Send to a safe place.
        router.replace('/register');
      }
      return;
    }
    
    // 3. Handle role-specific onboarding flows
    const isStudentIncomplete = userProfile.role === 'student' && !userProfile.deviceBound;
    if (isStudentIncomplete && !isOnboarding) {
        router.replace('/student/onboarding');
        return;
    }

    const isFacultyIncomplete = userProfile.role === 'faculty' && !userProfile.department;
    if (isFacultyIncomplete && !pathname.startsWith('/faculty/register')) {
        router.replace('/faculty/register/step-3');
        return;
    }
    
    const isProfileComplete = !isStudentIncomplete && !isFacultyIncomplete;

    // 4. Determine the correct dashboard path for the authenticated user
    const userRoleKey = (userProfile.designation && rolePathMapping[userProfile.designation]) 
        ? userProfile.designation 
        : userProfile.role;
    const expectedPathSegment = rolePathMapping[userRoleKey];
    const dashboardPath = expectedPathSegment ? dashboardPaths[expectedPathSegment] : null;

    if (!dashboardPath) {
        // Fallback for an unknown role/designation combo, redirect to login to be safe.
        router.replace('/login'); 
        return;
    }

    // 5. Redirect fully authenticated users away from public/onboarding pages to their dashboard
    if (isProfileComplete && (isPublicRoute || isRegistering || isOnboarding)) {
        if(pathname !== dashboardPath) {
          router.replace(dashboardPath);
        }
        return;
    }
    
    // 6. If the user is on a path that doesn't match their role, redirect them to their correct dashboard
    const currentPathSegment = pathname.split('/')[1];
    if (isProfileComplete && currentPathSegment && currentPathSegment !== expectedPathSegment && currentPathSegment !== 'chat') {
        if (pathname !== dashboardPath) {
            router.replace(dashboardPath);
        }
    }

  }, [user, userProfile, isLoading, router, pathname, isPublicRoute, isRegistering, isOnboarding]);

  // THIS IS THE KEY FIX: Never return null while loading on a protected route.
  if (isLoading && !isPublicRoute && !isRegistering) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  // If we are on a public route, or if we have finished loading, we can render the children.
  return <>{children}</>;
};

export default AuthGuard;
