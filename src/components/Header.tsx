'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth, useUser } from '@/firebase';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

export default function Header() {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useUser();

  const handleLogout = async () => {
    if (auth) {
      await auth.signOut();
      router.push('/login');
    }
  };

  const getDashboardUrl = () => {
      if (!user || !user.role) return '/guest/role-selection'; // Guests go to role selection
      return `/${user.role}/dashboard`;
  }
  
  const noHeaderPaths = ['/login', '/signup', '/forgot-password', '/reset-password', '/onboarding', '/', '/guest/role-selection'];
  const isAuthPage = noHeaderPaths.some(path => pathname.startsWith(path) && (path === '/' ? pathname === '/' : true));


  // Don't render the header on auth pages, the landing page, or guest role selection
  if (isAuthPage) {
      return null;
  }

  return (
    <header className={cn(
        "sticky top-0 z-40 flex h-16 items-center justify-between px-4 md:px-6 border-b bg-background/80 backdrop-blur-md"
    )}>
       <Link href={getDashboardUrl()} className="text-lg font-semibold">
          AttendSpark
        </Link>
        {user && !user.role && (
             <Button size="sm" onClick={() => router.push('/signup')}>
                Sign Up
            </Button>
        )}
    </header>
  );
}
