
'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser } from '@/firebase';
import { cn } from '@/lib/utils';

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useUser();

  const getDashboardUrl = () => {
      if (!user) return '/login'; // If no user, link to login
      if (!user.role) return '/signup'; // Incomplete profile, go to signup
      return `/${user.role}/dashboard`;
  }
  
  const noHeaderPaths = [
    '/',
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
  ];
  
  const isAuthPage = noHeaderPaths.includes(pathname) || pathname.startsWith('/signup/');

  if (isAuthPage) {
      return null;
  }

  return (
    <header className={cn(
        "sticky top-0 z-40 flex h-14 items-center justify-between px-4 md:px-6 border-b bg-background/80 backdrop-blur-md"
    )}>
       <Link href={getDashboardUrl()} className="text-lg font-semibold">
          AttendSpark
        </Link>
    </header>
  );
}
