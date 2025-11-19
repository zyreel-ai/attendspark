
'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Home, CalendarCheck, UserCircle, Users, ShieldAlert, Monitor, QrCode, Settings, BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';

const studentNavItems = [
    { href: '/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
    { href: '/attendance?tab=scanner', icon: <QrCode className="h-5 w-5" />, label: 'Scanner' },
    { href: '/profile', icon: <UserCircle className="h-5 w-5" />, label: 'Profile' },
    { href: '/settings', icon: <Settings className="h-5 w-5" />, label: 'Settings' },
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


export default function BottomNavigation() {
  const pathname = usePathname();
  const role = pathname.split('/')[1];

  if (!['student', 'faculty', 'admin'].includes(role)) {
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
          const isActive = pathname === item.href || (item.href.includes('?') && pathname.startsWith(item.href.split('?')[0])) || (item.label !== 'Dashboard' && pathname.startsWith(item.href) && item.href !== `/${role}/dashboard`);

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
