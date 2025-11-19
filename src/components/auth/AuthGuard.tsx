'use client';
import { useUser } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import LoadingSpinner from '@/components/LoadingSpinner';

const unprotectedRoutes = ['/login', '/signup', '/onboarding/role', '/onboarding/details'];

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isUserLoading) {
      const isProtectedRoute = !unprotectedRoutes.some(route => pathname.startsWith(route));
      
      if (!user && isProtectedRoute) {
        router.replace('/login');
      } else if (user && !isProtectedRoute && !pathname.startsWith('/onboarding')) {
        router.replace('/role-selector');
      }
    }
  }, [user, isUserLoading, router, pathname]);

  if (isUserLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
