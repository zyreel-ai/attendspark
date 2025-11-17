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
      if (!user) return '/'; // If no user, link to landing page
      if (!user.role) return '/signup'; // Incomplete profile, go to signup
      return `/${user.role}/dashboard`;
  }
  
  const noHeaderPaths = ['/login', '/signup', '/'];
  const isAuthPage = noHeaderPaths.some(path => pathname.startsWith(path) && (path === '/' ? pathname === '/' : true));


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
        <Button size="sm" variant="outline" onClick={handleLogout}>
            Logout
        </Button>
    </header>
  );
}
