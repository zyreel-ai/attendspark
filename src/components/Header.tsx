'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useGeofence } from '@/context/GeofenceContext';
import { cn } from '@/lib/utils';


export default function Header() {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useUser();
  const { isGeofenceEnabled, toggleGeofence } = useGeofence();

  const handleLogout = () => {
    auth.signOut().then(() => {
      router.push('/');
    });
  };

  const getDashboardUrl = () => {
      if (!user || !user.role) return '/';
      return `/${user.role}/dashboard`;
  }
  
  const isAuthPage = pathname === '/' || pathname === '/signup';

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-background/80 backdrop-blur-md px-4 md:px-6">
       <Link href={getDashboardUrl()} className="flex items-center gap-2 text-lg font-semibold md:text-base">
          AttendSpark
        </Link>
      
      {!isAuthPage && (
        <div className="flex w-full items-center gap-4 md:ml-auto md:gap-2 lg:gap-4">
            {user?.role === 'student' && (
                <div className="ml-auto flex items-center space-x-2">
                    <Switch id="geofence-toggle" checked={isGeofenceEnabled} onCheckedChange={toggleGeofence} />
                    <Label htmlFor="geofence-toggle">Geofence</Label>
                </div>
            )}
            <div className={cn("flex items-center", {'ml-auto': user?.role !== 'student'})}>
                <Button onClick={handleLogout} variant="outline">Logout</Button>
            </div>
        </div>
      )}
    </header>
  );
}
