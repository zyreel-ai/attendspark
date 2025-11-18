
'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Home, CalendarCheck, UserCircle, Users, ShieldAlert, Monitor, QrCode } from 'lucide-react';
import { cn } from '@/lib/utils';

const studentNavItems = [
    { href: '/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
    { href: '/attendance?tab=scanner', icon: <QrCode className="h-5 w-5" />, label: 'Scanner' },
    { href: '/profile', icon: <UserCircle className="h-5 w-5" />, label: 'Profile' },
];

const facultyNavItems = [
    { href: '/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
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

  // Do not render bottom nav on the consolidated profile page
  if (pathname.startsWith('/student/profile')) {
      return null;
  }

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
  
  const gridColsClass = `grid-cols-${roleNavItems.length}`;

  return (
    <div className={cn("fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 backdrop-blur-sm md:hidden", `grid ${gridColsClass}`)}>
        {roleNavItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== `/${role}/dashboard` && pathname.startsWith(item.href));

          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 p-2 h-16 transition-colors',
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
