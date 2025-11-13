'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Calendar, ScanLine, User as UserIcon, History } from 'lucide-react';
import { useUser } from '@/firebase';
import { cn } from '@/lib/utils';


const studentLinks = [
  { href: '/student/dashboard', icon: Home, label: 'Home' },
  { href: '/student/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/student/attendance', icon: ScanLine, label: 'Scanner' },
  { href: '/student/profile', icon: UserIcon, label: 'Profile' },
];

const facultyLinks = [
  { href: '/faculty/dashboard', icon: Home, label: 'Home' },
  { href: '/faculty/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/faculty/history', icon: History, label: 'History' },
  { href: '/faculty/profile', icon: UserIcon, label: 'Profile' },
];

const adminLinks = [
  { href: '/admin/dashboard', icon: Home, label: 'Home' },
  { href: '/admin/users', icon: UserIcon, label: 'Users' },
  { href: '/admin/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/admin/analytics', icon: History, label: 'Analytics' },
  { href: '/admin/profile', icon: UserIcon, label: 'Profile' },
];


export default function BottomNavigation() {
  const { user } = useUser();
  const pathname = usePathname();

  if (!user || !user.role) {
    return null;
  }

  const roleLinks = {
    student: studentLinks,
    faculty: facultyLinks,
    admin: adminLinks,
  };

  const links = roleLinks[user.role] || [];
  
  return (
    <nav className="fixed bottom-0 left-0 z-40 w-full h-16 bg-background/80 backdrop-blur-md border-t">
      <div 
        className="grid h-full max-w-lg mx-auto font-medium" 
        style={{ gridTemplateColumns: `repeat(${links.length}, 1fr)` }}
      >
        {links.map(({ href, icon: Icon, label }) => {
          // More specific check for active state.
          // True if the current path is exactly the href or starts with it followed by a '/'.
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} className="inline-flex flex-col items-center justify-center px-5 hover:bg-muted/50 group">
              <Icon className={cn("w-6 h-6 mb-1 text-muted-foreground group-hover:text-primary", { "text-primary": isActive })} />
              <span className={cn("text-xs text-muted-foreground group-hover:text-primary", { "text-primary": isActive })}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
    