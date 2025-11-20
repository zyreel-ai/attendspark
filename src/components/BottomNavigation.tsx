
'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Home, CalendarCheck, UserCircle, Users, ShieldAlert, Monitor, QrCode, BarChart3, Edit, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Skeleton } from './ui/skeleton';

const studentNavItems = [
    { href: '/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
    { href: '/attendance', icon: <QrCode className="h-5 w-5" />, label: 'Scanner' },
    { href: '/profile', icon: <UserCircle className="h-5 w-5" />, label: 'Profile' },
];

const facultyNavItems = [
    { href: '/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
    { href: '/analytics', icon: <BarChart3 className="h-5 w-5" />, label: 'Analytics' },
    { href: '/profile', icon: <UserCircle className="h-5 w-5" />, label: 'Profile' },
];

const adminNavItems = [
    { href: '/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/users', icon: <Users className="h-5 w-5" />, label: 'Users' },
    { href: '/sessions', icon: <Monitor className="h-5 w-5" />, label: 'Sessions'},
    { href: '/proxy-alerts', icon: <ShieldAlert className="h-5 w-5" />, label: 'Alerts' },
];

interface UserProfile {
  role?: 'student' | 'faculty' | 'admin';
}

function NavigationSkeleton() {
    return (
        <div className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t bg-background/95 backdrop-blur-sm md:hidden">
            {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center justify-center gap-1 p-2 h-16 w-full">
                    <Skeleton className="h-6 w-6 rounded-md" />
                    <Skeleton className="h-3 w-12" />
                </div>
            ))}
        </div>
    )
}

export default function BottomNavigation() {
  const pathname = usePathname();
  const { user } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);
  
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);
  const role = userProfile?.role;
  
  if (!user || isProfileLoading) {
    const isAdminOrFaculty = pathname.includes('/admin') || pathname.includes('/faculty');
    // Only show skeleton if we are on a page that *should* have a nav bar
    if (isAdminOrFaculty || pathname.includes('/student')) {
       return <NavigationSkeleton />;
    }
    return null;
  }
  
  if (!role || !['student', 'faculty', 'admin'].includes(role)) {
    return null;
  }
  
  let navItems;
  switch (role) {
    case 'student':
      navItems = studentNavItems;
      break;
    case 'faculty':
      navItems = facultyNavItems;
      break;
    case 'admin':
      navItems = adminNavItems;
      break;
    default:
      return null;
  }

  const roleNavItems = navItems.map(item => ({
      ...item,
      href: `/${role}${item.href}`
  }));
  
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t bg-background/95 backdrop-blur-sm md:hidden">
        {roleNavItems.map((item) => {
          const itemBaseHref = item.href.split('?')[0];
          // More robust active check for dashboard and nested routes
          const isActive = (item.href.endsWith('/dashboard') && pathname === item.href) || 
                         (!item.href.endsWith('/dashboard') && pathname.startsWith(itemBaseHref));

          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 p-2 h-16 w-full transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {item.icon}
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
    </div>
  );
}
