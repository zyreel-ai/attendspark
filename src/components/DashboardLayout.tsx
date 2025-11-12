'use client';

import { useRouter } from 'next/navigation';
import { Button } from './ui/button';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase/auth/use-user';
import { useEffect } from 'react';

export default function DashboardLayout({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles: string[];
}) {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const auth = useAuth();
  const { toast } = useToast();

  const handleLogout = async () => {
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

  useEffect(() => {
    if (isUserLoading) {
      return; // Wait until loading is complete
    }

    if (!user) {
      // If not loading and no user, redirect to login
      router.push('/');
      return;
    }

    if (!allowedRoles.includes(user.role)) {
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

  if (isUserLoading || !user || !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading & Checking Permissions...</p>
      </div>
    );
  }

  const roleDisplay = user.role === 'fee-management' ? 'Fee Management' : user.role.charAt(0).toUpperCase() + user.role.slice(1);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b bg-card p-4">
        <h1 className="text-xl font-bold">
          {roleDisplay} Dashboard
        </h1>
        <div className="flex items-center gap-4">
          <span>Welcome, {user.name}</span>
          <Button onClick={handleLogout} variant="outline">Logout</Button>
        </div>
      </header>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
