'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Calendar, ScanLine, User as UserIcon, BarChart3, Users, History } from 'lucide-react';
import { useUser } from '@/firebase';
import { cn } from '@/lib/utils';


const studentLinks = [
  { href: '/student/dashboard', icon: Home, label: 'Home' },
  { href: '/student/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/student/attendance', icon: ScanLine, label: 'Attendance' },
  { href: '/student/profile', icon: UserIcon, label: 'Profile' },
];

const facultyLinks = [
  { href: '/faculty/dashboard', icon: Home, label: 'Home' },
  { href: '/faculty/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/faculty/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/faculty/profile', icon: UserIcon, label: 'Profile' },
];

const adminLinks = [
  { href: '/admin/dashboard', icon: Home, label: 'Home' },
  { href: '/admin/users', icon: Users, label: 'Users' },
  { href: '/admin/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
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
  
  // Special case for student attendance page
  if (user.role === 'student' && pathname.startsWith('/student/attendance')) {
      const attendanceLinks = [
        { href: '/student/dashboard', icon: Home, label: 'Home' },
        { href: '/student/timetable', icon: Calendar, label: 'Timetable' },
        { href: '/student/attendance', icon: ScanLine, label: 'Attendance' },
        { href: '/student/profile', icon: UserIcon, label: 'Profile' },
      ];
      return (
         <nav className="fixed bottom-0 left-0 z-40 w-full h-16 bg-background/80 backdrop-blur-md border-t">
          <div className="grid h-full max-w-lg grid-cols-4 mx-auto font-medium">
            {attendanceLinks.map(({ href, icon: Icon, label }) => {
                const isAttendanceActive = href === '/student/attendance';
                 return (
                    <Link key={href} href={href} className="inline-flex flex-col items-center justify-center px-5 hover:bg-muted/50 group">
                    <Icon className={cn("w-6 h-6 mb-1 text-muted-foreground group-hover:text-primary", { "text-primary": isAttendanceActive })} />
                    <span className={cn("text-xs text-muted-foreground group-hover:text-primary", { "text-primary": isAttendanceActive })}>
                        {label}
                    </span>
                    </Link>
                );
            })}
          </div>
        </nav>
      )
  }


  return (
    <nav className="fixed bottom-0 left-0 z-40 w-full h-16 bg-background/80 backdrop-blur-md border-t">
      <div 
        className="grid h-full max-w-lg mx-auto font-medium" 
        style={{ gridTemplateColumns: `repeat(${links.length}, 1fr)` }}
      >
        {links.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href || (pathname.startsWith(href) && href !== `/${user?.role}/dashboard`);
          const isDashboard = href === `/${user?.role}/dashboard`;
          const active = isDashboard ? pathname === href : isActive;

          return (
            <Link key={href} href={href} className="inline-flex flex-col items-center justify-center px-5 hover:bg-muted/50 group">
              <Icon className={cn("w-6 h-6 mb-1 text-muted-foreground group-hover:text-primary", { "text-primary": active })} />
              <span className={cn("text-xs text-muted-foreground group-hover:text-primary", { "text-primary": active })}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
