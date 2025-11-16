'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { User as UserIcon } from 'lucide-react';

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
      if (!user || !user.role) return '/';
      return `/${user.role}/dashboard`;
  }
  
  const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/signup') || pathname.startsWith('/forgot-password') || pathname.startsWith('/reset-password') || pathname.startsWith('/onboarding');
  const isLandingPage = pathname === '/';

  // Don't render the header on auth pages or the landing page
  if (isAuthPage || isLandingPage) {
      return null;
  }

  return (
    <header className={cn(
        "sticky top-0 z-50 flex h-16 items-center justify-center px-4 md:px-6 border-b bg-background/80 backdrop-blur-md"
    )}>
       <Link href={getDashboardUrl()} className="text-lg font-semibold">
          AttendSpark
        </Link>
    </header>
  );
}
