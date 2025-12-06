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
const registrationFlows = ['/student/register', '/faculty/register', '/admin/register'];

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
    'admin': 'admin', // Fallback for general admin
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

    // Wait until we know for sure if a user is logged in and what their profile is.
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    if (user && userProfile?.role) {
      // --- ONBOARDING CHECKS ---
      if (userProfile.role === 'student' && !userProfile.deviceBound && !isStudentOnboarding) {
          router.replace('/student/onboarding');
          return;
      }
      if (userProfile.role === 'faculty' && !userProfile.department && !isFacultyOnboarding) {
          router.replace('/faculty/register/step-3');
          return;
      }
      
      const { role, designation } = userProfile;
      // Prioritize designation for routing, fall back to role.
      const userKey = designation && rolePathMapping[designation] ? designation : role;
      const expectedPath = rolePathMapping[userKey];
      const dashboardPath = `/${expectedPath}/dashboard`;
      
      // If user is on a page they shouldn't be (public, another role's, etc.), redirect them.
      const isOnboardingPage = isStudentOnboarding || isFacultyOnboarding;
      if (isPublic || isRegistering || isOnboardingPage) {
        router.replace(dashboardPath);
        return;
      }
      
      // --- ROUTE GUARDING ---
      const currentTopLevelPath = pathname.split('/')[1];

      // Allow all authenticated users (especially admins/faculty) to access the unified chat module
      if (currentTopLevelPath === 'chat') {
        return; 
      }
      
      if (currentTopLevelPath !== expectedPath) {
          router.replace(dashboardPath);
      }

    } else if (user && !userProfile) { // Authenticated but no profile (mid-registration)
        if (!isRegistering) {
            router.replace('/register');
        }
    } else if (!user) { // Not authenticated
      if (!isPublic && !isRegistering) {
        router.replace('/landing');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublic = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';

  // Show a loading spinner on protected routes while we verify the user.
  if (isLoading && !isPublic) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  // If we are on a protected route and still loading, we show the spinner.
  // Otherwise, if we're on a public route or done loading, we show the children.
  return <>{isLoading && !isPublic ? null : children}</>;
};

export default AuthGuard;
