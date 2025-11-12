'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, Calendar, QrCode, ScanLine, User as UserIcon } from 'lucide-react';
import { useUser } from '@/firebase';
import { cn } from '@/lib/utils';

const commonLinks = [
  { href: '/dashboard', icon: Home, label: 'Home' },
];

const studentLinks = [
  { href: '/student/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/student/attendance', icon: ScanLine, label: 'Scanner' },
  { href: '/student/profile', icon: UserIcon, label: 'Profile' },
];

const facultyLinks = [
  { href: '/faculty/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/faculty/attendance', icon: QrCode, label: 'QR Code' },
  { href: '/faculty/profile', icon: UserIcon, label: 'Profile' },
];

const adminLinks = [
  { href: '/admin/users', icon: Users, label: 'Users' },
  { href: '/admin/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/admin/profile', icon: UserIcon, label: 'Profile' },
];


export default function BottomNavigation() {
  const { user } = useUser();
  const pathname = usePathname();

  if (!user || !user.role) {
    return null;
  }

  const roleLinks = {
    student: [
        { href: `/${user.role}/dashboard`, icon: Home, label: 'Home' },
        ...studentLinks
    ],
    faculty: [
        { href: `/${user.role}/dashboard`, icon: Home, label: 'Home' },
        ...facultyLinks
    ],
    admin: [
        { href: `/${user.role}/dashboard`, icon: Home, label: 'Home' },
        ...adminLinks
    ],
  };

  const links = roleLinks[user.role] || [];
  
  return (
    <nav className="fixed bottom-0 left-0 z-50 w-full h-16 bg-background border-t">
      <div className="grid h-full max-w-lg grid-cols-4 mx-auto font-medium">
        {links.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href;
          return (
            <Link key={href} href={href} className="inline-flex flex-col items-center justify-center px-5 hover:bg-muted group">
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
