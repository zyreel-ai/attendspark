'use client';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Home, CalendarCheck, UserCircle } from 'lucide-react';

const navItems = [
    { href: '/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
    { href: '/profile', icon: <UserCircle className="h-5 w-5" />, label: 'Profile' },
];

export default function BottomNavigation() {
  const pathname = usePathname();
  const router = useRouter();

  // Determine the base path (e.g., /student, /faculty)
  const role = pathname.split('/')[1];

  if (!['student', 'faculty', 'admin'].includes(role)) {
    return null; // Don't render if not in a role-specific section
  }

  const roleNavItems = navItems.map(item => ({
      ...item,
      href: `/${role}${item.href.replace('/dashboard', '/dashboard')}` // Adjust paths for roles
  }));
  
  if (role === 'admin') {
      return null; // Admin has no bottom nav
  }


  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 backdrop-blur-sm">
      <div className="flex h-16 items-center justify-around">
        {roleNavItems.map((item) => {
          // A more robust active check
          const isActive = (item.href === `/${role}/dashboard` && pathname === item.href) || 
                           (item.href !== `/${role}/dashboard` && pathname.startsWith(item.href));

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex flex-col items-center gap-1 p-2 transition-colors ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.icon}
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
