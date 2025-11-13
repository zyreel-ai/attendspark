'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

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
  
  const isAuthPage = pathname === '/login' || pathname === '/signup';
  const isLandingPage = pathname === '/';

  return (
    <header className={cn(
        "sticky top-0 z-50 flex h-16 items-center gap-4 backdrop-blur-md px-4 md:px-6",
        isAuthPage ? "" : "border-b bg-background/80"
    )}>
      {!isLandingPage && !isAuthPage && (
       <Link href={getDashboardUrl()} className="flex items-center gap-2 text-lg font-semibold md:text-base">
          AttendSpark
        </Link>
      )}
      
      {!isLandingPage && !isAuthPage && user && (
        <div className="flex w-full items-center gap-4 md:ml-auto md:gap-2 lg:gap-4">
            <div className="ml-auto flex items-center">
                <Button onClick={handleLogout} variant="outline">Logout</Button>
            </div>
        </div>
      )}
    </header>
  );
}
