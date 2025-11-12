'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useGeofence } from '@/context/GeofenceContext';

export default function Header() {
  const auth = useAuth();
  const router = useRouter();
  const { user } = useUser();
  const { isGeofenceEnabled, toggleGeofence } = useGeofence();

  const handleLogout = () => {
    auth.signOut().then(() => {
      router.push('/');
    });
  };

  const getDashboardUrl = () => {
      if (!user) return '/';
      // This is a placeholder. You need to fetch the user's role from your database.
      // For this example, we'll assume a role property exists on the user object.
      const role = (user as any).role || 'student';
      return `/${role}/dashboard`;
  }

  return (
    <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
      <nav className="hidden flex-col gap-6 text-lg font-medium md:flex md:flex-row md:items-center md:gap-5 md:text-sm lg:gap-6">
        <Link href={getDashboardUrl()} className="flex items-center gap-2 text-lg font-semibold md:text-base">
          AttendSpark
        </Link>
      </nav>
      <div className="flex w-full items-center gap-4 md:ml-auto md:gap-2 lg:gap-4">
        <div className="ml-auto flex items-center space-x-2">
          <Switch id="geofence-toggle" checked={isGeofenceEnabled} onCheckedChange={toggleGeofence} />
          <Label htmlFor="geofence-toggle">Geofence</Label>
        </div>
        <Button onClick={handleLogout} variant="outline">Logout</Button>
      </div>
    </header>
  );
}
