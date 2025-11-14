'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Calendar, ScanLine, User as UserIcon, BarChart3, Users, History, FileBadge } from 'lucide-react';
import { useUser } from '@/firebase';
import { cn } from '@/lib/utils';


const studentLinks = [
  { href: '/student/dashboard', icon: Home, label: 'Home' },
  { href: '/student/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/student/attendance', icon: ScanLine, label: 'Attendance' },
  { href: '/student/history', icon: History, label: 'History' },
  { href: '/student/profile', icon: UserIcon, label: 'Profile' },
];

const facultyLinks = [
  { href: '/faculty/dashboard', icon: Home, label: 'Home' },
  { href: '/faculty/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/faculty/justifications', icon: FileBadge, label: 'Requests' },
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
  
  // Special handling to keep the 'Attendance' tab active on all its sub-pages
  if (user.role === 'student') {
      const isAttendancePath = pathname.startsWith('/student/attendance');
      return (
         <nav className="fixed bottom-0 left-0 z-50 w-full h-16 bg-background/80 backdrop-blur-md border-t">
          <div className="grid h-full max-w-lg grid-cols-5 mx-auto font-medium">
            {studentLinks.map(({ href, icon: Icon, label }) => {
                const isActive = (href === '/student/attendance' && isAttendancePath) || pathname === href;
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
      )
  }


  return (
    <nav className="fixed bottom-0 left-0 z-50 w-full h-16 bg-background/80 backdrop-blur-md border-t">
      <div 
        className="grid h-full max-w-lg mx-auto font-medium" 
        style={{ gridTemplateColumns: `repeat(${links.length}, 1fr)` }}
      >
        {links.map(({ href, icon: Icon, label }) => {
          // Exact match for dashboard, prefix match for others.
          const isActive = (href === `/${user?.role}/dashboard`) ? pathname === href : pathname.startsWith(href);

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
