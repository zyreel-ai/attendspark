
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc, setDoc } from 'firebase/firestore';
import { getDeviceFingerprint } from '@/lib/device-fingerprint';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
  designation?: 'Principal' | 'Dean' | 'HOD' | 'Managing Director' | 'Professor' | 'Associate Professor' | 'Assistant Professor' | 'Lecturer' | 'Class Incharge' | 'Department Attendance Coordinator';
  deviceBound?: boolean;
  department?: string; // Used to check if faculty profile is complete
}

const publicRoutes = ['/login', '/register', '/landing'];
const registrationFlows = ['/student/register', '/faculty/register', '/admin/register'];
const roleDashboards: { [key: string]: string } = {
    'Principal': '/principal/dashboard',
    'Dean': '/dean/dashboard',
    'HOD': '/hod/dashboard',
    'Managing Director': '/md/dashboard',
    'Professor': '/professor/dashboard',
    'Associate Professor': '/faculty/dashboard',
    'Assistant Professor': '/faculty/dashboard',
    'Lecturer': '/faculty/dashboard',
    'Class Incharge': '/faculty/dashboard',
    'Department Attendance Coordinator': '/admin/dashboard',
    'student': '/student/dashboard',
    'faculty': '/faculty/dashboard',
    'admin': '/admin/dashboard'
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
        // ONBOARDING CHECKS
        // 1. Student Device Binding
        if (userProfile.role === 'student' && !userProfile.deviceBound && !isStudentOnboarding) {
            router.replace('/student/onboarding');
            return;
        }
        // 2. Faculty Profile Completion
        if (userProfile.role === 'faculty' && !userProfile.department && !isFacultyOnboarding) {
            router.replace('/faculty/register/step-3');
            return;
        }
      
      const { role, designation } = userProfile;
      let dashboardPath = roleDashboards.admin; // Fallback
      if (designation && roleDashboards[designation]) {
        dashboardPath = roleDashboards[designation];
      } else if (role && roleDashboards[role]) {
        dashboardPath = roleDashboards[role];
      }
      
      // If user is on a public or onboarding page after being fully set up, redirect to dashboard
      if (isPublic || isRegistering || isStudentOnboarding || isFacultyOnboarding) {
        router.replace(dashboardPath);
        return;
      }
      
      // ROUTE GUARDING: Ensure user is in the correct section of the app
      const currentTopLevelPath = pathname.split('/')[1];
      let expectedPath = role; // Default to role (student, faculty, admin)

      if (role === 'admin' && designation) {
          expectedPath = designation.toLowerCase().replace(/\s+/g, '-');
      }
      if (role === 'faculty' && designation === 'Professor') {
          expectedPath = 'professor';
      }

      if (currentTopLevelPath !== expectedPath) {
          // Allow faculty sub-roles to access the main /faculty dashboard
          if (!(role === 'faculty' && currentTopLevelPath === 'faculty')) {
              router.replace(dashboardPath);
          }
      }

    } else if (user && !userProfile) {
        // User is authenticated but has no profile document (mid-registration)
        if (!isRegistering && !isFacultyOnboarding) {
            router.replace('/register');
        }
    } else if (!user) { // User is not authenticated
      if (!isPublic && !isRegistering) {
        router.replace('/landing');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublic = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';

  if (isLoading && !isPublic) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;

// Helper function to call the non-blocking update
async function updateDocumentNonBlocking(docRef: any, data: any) {
  try {
    await setDoc(docRef, data, { merge: true });
  } catch (error) {
    console.error("Error updating document:", error);
  }
}
