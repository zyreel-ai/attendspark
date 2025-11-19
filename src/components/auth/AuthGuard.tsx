
'use client';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';
import { doc } from 'firebase/firestore';

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
}

const unprotectedRoutes = ['/login', '/signup'];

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
    const isAuthLoading = isUserLoading || (user && isProfileLoading);
    if (isAuthLoading) return;

    const isUnprotected = unprotectedRoutes.some(route => pathname.startsWith(route));

    if (!user) {
      // Not logged in. If not on landing page or an auth page, redirect to landing.
      if (pathname !== '/') {
        router.replace('/');
      }
    } else {
      // Logged in
      if (!userProfile?.role) {
        // Needs onboarding (role selection). If not already in signup flow, redirect.
        if (!pathname.startsWith('/signup')) {
          router.replace('/signup');
        }
      } else {
        // Has a role, completed onboarding.
        // If they are on a public/auth page, redirect them to their dashboard.
        if (isUnprotected || pathname === '/' || pathname.startsWith('/signup')) {
          router.replace(`/${userProfile.role}/dashboard`);
        }
      }
    }
  }, [user, isUserLoading, userProfile, isProfileLoading, router, pathname]);

  const isLoading = isUserLoading || (user && isProfileLoading);
  const isAuthPage = unprotectedRoutes.some(route => pathname.startsWith(route)) || pathname === '/';

  // Show loading spinner for protected routes, but render auth pages immediately for non-logged-in users.
  if (isLoading && !(!user && isAuthPage)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
