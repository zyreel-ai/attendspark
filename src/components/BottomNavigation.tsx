
'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Home, CalendarCheck, UserCircle, Users, ShieldAlert, Monitor, QrCode, BarChart3, Edit, Settings, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Skeleton } from './ui/skeleton';

const studentNavItems = [
    { href: '/student/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/student/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
    { href: '/student/attendance', icon: <QrCode className="h-5 w-5" />, label: 'Scanner' },
    { href: '/student/profile', icon: <UserCircle className="h-5 w-5" />, label: 'Profile' },
];

const facultyNavItems = [
    { href: '/faculty/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/faculty/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
    { href: '/faculty/analytics', icon: <BarChart3 className="h-5 w-5" />, label: 'Analytics' },
    { href: '/faculty/profile', icon: <UserCircle className="h-5 w-5" />, label: 'Profile' },
];

const adminNavItems = [
    { href: '/admin/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/admin/users', icon: <Users className="h-5 w-5" />, label: 'Users' },
    { href: '/admin/timetable', icon: <Calendar className="h-5 w-5" />, label: 'Timetable' },
    { href: '/admin/sessions', icon: <Monitor className="h-5 w-5" />, label: 'Sessions'},
    { href: '/admin/proxy-alerts', icon: <ShieldAlert className="h-5 w-5" />, label: 'Alerts' },
];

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
  
  const getRoleFromPath = () => {
    if (pathname.startsWith('/student')) return 'student';
    if (pathname.startsWith('/faculty')) return 'faculty';
    if (pathname.startsWith('/admin')) return 'admin';
    return null;
  }
  
  const role = getRoleFromPath();

  if (!role) {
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
  
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t bg-background/95 backdrop-blur-sm md:hidden">
        {navItems.map((item) => {
          const itemBaseHref = item.href.split('?')[0];
          const isActive = pathname === itemBaseHref || (itemBaseHref !== '/student/dashboard' && pathname.startsWith(itemBaseHref));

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
