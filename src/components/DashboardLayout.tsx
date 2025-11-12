'use client';

import { useRouter } from 'next/navigation';
import { Button } from './ui/button';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase/auth/use-user';
import { useEffect } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LogOut, User as UserIcon, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function DashboardLayout({
  children,
  allowedRoles,
  title,
  showBackButton = false,
}: {
  children: React.ReactNode;
  allowedRoles?: string[];
  title: string;
  showBackButton?: boolean;
}) {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const auth = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (isUserLoading) {
      return; // Wait until loading is complete
    }

    if (!user) {
      // If not loading and no user, redirect to login
      router.push('/');
      return;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      // If user's role is not allowed, show an error, sign out, and redirect
      toast({
        variant: 'destructive',
        title: 'Authorization Failed',
        description: 'You are not authorized to access this page.',
      });
      signOut(auth).then(() => {
        router.push('/');
      });
    }
  }, [user, isUserLoading, router, auth, toast, allowedRoles]);


  const handleLogout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      toast({
        title: 'Logged Out',
        description: 'You have been successfully logged out.',
      });
      router.push('/'); // Redirect to homepage after logout
    } catch (error) {
      console.error('Logout failed:', error);
      toast({
        variant: 'destructive',
        title: 'Logout Failed',
        description: 'An unexpected error occurred.',
      });
    }
  };

  if (isUserLoading || !user || (allowedRoles && !allowedRoles.includes(user.role))) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading & Checking Permissions...</p>
      </div>
    );
  }

  const userInitials = user.name?.split(' ').map((n) => n[0]).join('') || 'U';
  const userRolePath = user.role;

  const handleBack = () => {
    if (user) {
      router.push(`/${user.role}/dashboard`);
    } else {
      router.push('/');
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-background/95 px-4 shadow-sm backdrop-blur-sm md:px-6">
        <div className="flex items-center gap-2">
            {showBackButton && (
                <Button variant="ghost" size="icon" onClick={handleBack} className="md:hidden">
                    <ArrowLeft />
                </Button>
            )}
             <h1 className="text-xl font-bold tracking-tight">
                {title}
            </h1>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full">
              <Avatar className="h-9 w-9">
                <AvatarImage src={user.profileImageUrl || ''} alt={user.name || 'User'} />
                <AvatarFallback>{userInitials}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user.name}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push(`/${userRolePath}/profile`)}>
              <UserIcon className="mr-2 h-4 w-4" />
              <span>Profile</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              <span>Logout</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <main className="flex-1 p-4 md:p-8">
        <div className={cn(!showBackButton && 'md:hidden')}>
            {showBackButton && (
                 <Button variant="outline" size="sm" onClick={handleBack} className="mb-4 hidden items-center gap-2 md:inline-flex">
                    <ArrowLeft />
                    Back
                </Button>
            )}
        </div>
        {children}
      </main>
    </div>
  );
}
