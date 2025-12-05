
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
    if (isUserLoading || (user && isProfileLoading)) {
      return; 
    }

    const isPublic = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';

    if (user) {
      if (userProfile?.role) {
        const { role, designation } = userProfile;
        
        let dashboardPath = roleDashboards[role] || '/';
        if (designation && roleDashboards[designation]) {
            dashboardPath = roleDashboards[designation];
        }

        if (isPublic) {
          router.replace(dashboardPath);
          return;
        }

        const rolePath = `/${(designation?.toLowerCase().replace(/\s+/g, '-') || role)}`;
        if (role === 'admin' || role === 'faculty') {
            if (!pathname.startsWith(rolePath)) {
                // Allow access to the generic /admin route for certain tasks if needed
                if (!(role === 'admin' && pathname.startsWith('/admin'))) {
                    router.replace(dashboardPath);
                    return;
                }
            }
        } else if (role === 'student' && !pathname.startsWith(`/${role}`)) {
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
