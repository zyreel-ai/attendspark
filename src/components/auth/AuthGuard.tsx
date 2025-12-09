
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

const publicRoutes = ['/', '/login', '/register'];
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
  
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));
  const isRegistering = registrationFlows.some(route => pathname.startsWith(route));
  const isOnboarding = onboardingFlows.some(route => pathname.startsWith(route));

  useEffect(() => {
    if (isLoading) {
      return; 
    }

    // 1. Handle unauthenticated users
    if (!user) {
      // If user is not logged in and not on a public/registration route, do nothing.
      // Next.js will render the page. If they try to access a protected route,
      // this effect will re-run on the client and redirect, but the initial load is handled.
      if (!isPublicRoute && !isRegistering) {
        router.replace('/');
      }
      return;
    }

    // --- At this point, user is authenticated ---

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

    // 4. Determine the correct dashboard path for the authenticated, fully-profiled user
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

    // 5. Redirect fully authenticated and profiled users away from public/onboarding pages
    if (isProfileComplete && (isPublicRoute || isRegistering || isOnboarding)) {
        router.replace(dashboardPath);
        return;
    }
    
    // 6. Enforce role-based routing for authenticated users on protected pages
    const currentPathSegment = pathname.split('/')[1];
    if (isProfileComplete && currentPathSegment && currentPathSegment !== 'chat' && currentPathSegment !== expectedPathSegment) {
        router.replace(dashboardPath);
    }

  }, [user, userProfile, isLoading, router, pathname, isPublicRoute, isRegistering, isOnboarding]);

  // Render a loading spinner only for protected routes while authentication is being checked.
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
