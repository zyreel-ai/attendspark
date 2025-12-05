
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
  designation?: 'Principal' | 'Dean' | 'HOD' | 'Managing Director' | 'Professor';
}

const publicRoutes = ['/login', '/register', '/landing'];
const roleDashboards: { [key: string]: string } = {
    'Principal': '/principal/dashboard',
    'Dean': '/dean/dashboard',
    'HOD': '/hod/dashboard',
    'Managing Director': '/md/dashboard',
    'Professor': '/professor/dashboard',
    'student': '/student/dashboard',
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

  useEffect(() => {
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    const isPublic = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';

    if (user) {
      if (userProfile?.role) {
        let dashboardPath = '/';
        const designation = userProfile.designation;
        const role = userProfile.role;

        if ((role === 'admin' || role === 'faculty') && designation && roleDashboards[designation]) {
            dashboardPath = roleDashboards[designation];
        } else if (role === 'student' || role === 'faculty') {
            dashboardPath = roleDashboards[role];
        } else {
            // Fallback for general admin or other cases
            dashboardPath = '/admin/dashboard'; 
        }

        if (isPublic) {
          router.replace(dashboardPath);
          return;
        }

        const currentRolePath = `/${(designation?.toLowerCase().replace(' ', '-') || role)}`;
        if (!pathname.startsWith(currentRolePath) && (role === 'admin' || designation === 'Professor') && !pathname.startsWith('/admin') ) {
             router.replace(dashboardPath);
             return;
        }

      } else {
        if (!pathname.startsWith('/register')) {
          router.replace('/register');
        }
      }
    } 
    else {
      if (!isPublic) {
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
