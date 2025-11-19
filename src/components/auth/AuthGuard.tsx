
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
}

const publicRoutes = ['/login', '/signup'];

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
    const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';
    
    if (isUserLoading || (user && isProfileLoading)) {
      return; // Wait until authentication and profile loading are complete
    }

    if (user) {
      // User is logged in
      const role = userProfile?.role;
      if (role) {
        // User has a role, they are fully authenticated.
        const dashboardPath = `/${role}/dashboard`;
        // If they are on a public page (like login/signup) or the root, redirect to their dashboard.
        if (isPublicRoute) {
          router.replace(dashboardPath);
        }
        // If they are on a page for another role, redirect them to their own dashboard.
        else if (!pathname.startsWith(`/${role}`)) {
            router.replace(dashboardPath);
        }
      } else {
        // User is logged in but has no role (needs onboarding).
        // If not already in the signup/onboarding flow, redirect them.
        if (!pathname.startsWith('/signup')) {
            router.replace('/signup');
        }
      }
    } else {
      // User is not logged in.
      // If they are trying to access a protected page, redirect to login page.
      if (!isPublicRoute) {
        router.replace('/login');
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route)) || pathname === '/';

  // Show a loading spinner for all routes while checking authentication state.
  if (isLoading && !isPublicRoute) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
