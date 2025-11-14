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
  
  const getProfileUrl = () => {
      if (!user || !user.role) return '/';
      return `/${user.role}/profile`;
  }
  
  const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/signup') || pathname.startsWith('/forgot-password');
  const isLandingPage = pathname === '/';

  // Don't render the header on auth pages or the landing page
  if (isAuthPage || isLandingPage) {
      return null;
  }

  return (
    <header className={cn(
        "sticky top-0 z-50 flex h-16 items-center gap-4 backdrop-blur-md px-4 md:px-6 border-b bg-background/80"
    )}>
       <Link href={getDashboardUrl()} className="flex items-center gap-2 text-lg font-semibold md:text-base">
          AttendSpark
        </Link>
      
      {user && (
        <div className="flex w-full items-center gap-4 md:ml-auto md:gap-2 lg:gap-4">
            <div className="ml-auto flex items-center">
                <Link href={getProfileUrl()} passHref>
                    <Button variant="outline">
                        <UserIcon className="h-4 w-4 mr-2" />
                        My Profile
                    </Button>
                </Link>
            </div>
        </div>
      )}
    </header>
  );
}
