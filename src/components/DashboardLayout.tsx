
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, Calendar, BarChart3, ShieldAlert, Monitor, Settings, User, SlidersHorizontal, Lock, Book, MapPin, Award, School } from 'lucide-react';
import { cn } from '@/lib/utils';
import BottomNavigation from '@/components/BottomNavigation';

type NavItem = {
    href: string;
    icon: React.ElementType;
    label: string;
    roles: ('Principal' | 'Dean' | 'HOD' | 'Professor' | 'Admin' | 'AllAdmins')[]; // 'AllAdmins' is a catch-all for any admin type
};

const allNavItems: NavItem[] = [
  // Principal
  { href: '/principal/dashboard', icon: Home, label: 'Dashboard', roles: ['Principal'] },
  { href: '/principal/users', icon: Users, label: 'Users', roles: ['Principal'] },
  { href: '/principal/timetable', icon: Calendar, label: 'Timetable', roles: ['Principal'] },
  { href: '/principal/courses', icon: Book, label: 'Courses', roles: ['Principal'] },
  { href: '/principal/rooms', icon: MapPin, label: 'Rooms', roles: ['Principal'] },
  { href: '/principal/analytics', icon: BarChart3, label: 'Analytics', roles: ['Principal'] },
  { href: '/principal/proxy-alerts', icon: ShieldAlert, label: 'Proxy Alerts', roles: ['Principal'] },
  { href: '/principal/sessions', icon: Monitor, label: 'Live Sessions', roles: ['Principal'] },
  { href: '/principal/anti-proxy', icon: Settings, label: 'Anti-Proxy', roles: ['Principal'] },
  
  // Dean
  { href: '/dean/dashboard', icon: Home, label: 'Dashboard', roles: ['Dean'] },
  { href: '/dean/analytics', icon: BarChart3, label: 'Academics', roles: ['Dean'] },
  { href: '/dean/defaulters', icon: Users, label: 'Defaulters', roles: ['Dean'] },
  { href: '/dean/approvals', icon: ShieldAlert, label: 'Approvals', roles: ['Dean'] },

  // HOD
  { href: '/hod/dashboard', icon: Home, label: 'Dashboard', roles: ['HOD'] },
  { href: '/hod/faculty', icon: Users, label: 'My Faculty', roles: ['HOD'] },
  { href: '/hod/students', icon: Users, label: 'My Students', roles: ['HOD'] },
  { href: '/hod/timetable', icon: Calendar, label: 'My Timetable', roles: ['HOD'] },

  // Professor
  { href: '/professor/dashboard', icon: Home, label: 'Dashboard', roles: ['Professor'] },
  { href: '/professor/analytics', icon: BarChart3, label: 'Dept. Analytics', roles: ['Professor'] },
  { href: '/professor/faculty', icon: Users, label: 'Dept. Faculty', roles: ['Professor'] },
  { href: '/professor/students', icon: Users, label: 'Dept. Students', roles: ['Professor'] },
  { href: '/professor/approvals', icon: ShieldAlert, label: 'Approvals', roles: ['Professor'] },


  // Common Admin items
  { href: '/admin/roles', icon: Award, label: 'Roles', roles: ['AllAdmins'] },
  { href: '/admin/diagnostics', icon: SlidersHorizontal, label: 'Diagnostics', roles: ['AllAdmins'] },
  { href: '/admin/security', icon: Lock, label: 'Security', roles: ['AllAdmins'] },
  { href: '/admin/profile', icon: User, label: 'My Profile', roles: ['AllAdmins'] },
];

function DesktopSidebar({ userDesignation, userRole }: { userDesignation: string, userRole: string }) {
  const pathname = usePathname();

  const getFilteredNavItems = () => {
    if (userRole !== 'admin' && userRole !== 'faculty') return [];
    
    // For faculty with designation 'Professor'
    if (userRole === 'faculty' && userDesignation === 'Professor') {
      return allNavItems.filter(item => item.roles.includes('Professor'));
    }

    // For admins (Principal, Dean, HOD)
    if (userRole === 'admin') {
      return allNavItems.filter(item => 
        item.roles.includes(userDesignation as any) || item.roles.includes('AllAdmins')
      );
    }
    
    return [];
  };
  
  const navItems = getFilteredNavItems();
  const dashboardLink = `/${userDesignation.toLowerCase().replace(' ', '-')}/dashboard`;

  return (
    <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
            <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                <Link href={dashboardLink} className="flex items-center gap-2 font-semibold">
                    <School className="h-6 w-6" />
                    <span>AttendSpark {userDesignation}</span>
                </Link>
            </div>
            <div className="flex-1 overflow-y-auto">
                <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
                    {navItems.map((item) => (
                        <Link
                            key={item.label}
                            href={item.href}
                            className={cn(
                                'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                                pathname.startsWith(item.href) && 'bg-muted text-primary'
                            )}
                        >
                            <item.icon className="h-4 w-4" />
                            {item.label}
                        </Link>
                    ))}
                </nav>
            </div>
        </div>
    </div>
  );
}

export default function DashboardLayout({ children, userDesignation, userRole }: { children: React.ReactNode, userDesignation: string, userRole: string }) {
  if (userRole !== 'admin' && userRole !== 'faculty') {
      return <div className="flex items-center justify-center min-h-screen">Access Denied</div>;
  }
  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <DesktopSidebar userDesignation={userDesignation} userRole={userRole} />
      <div className="flex flex-col">
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">{children}</main>
        <BottomNavigation />
      </div>
    </div>
  );
}
