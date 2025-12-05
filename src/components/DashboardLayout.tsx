
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
    Home, Users, Calendar, BarChart3, ShieldAlert, Monitor, Settings, User, 
    SlidersHorizontal, Lock, Book, MapPin, Award, School, FileText, CheckSquare, 
    TrendingUp, Megaphone, UserX, GraduationCap 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import BottomNavigation from '@/components/BottomNavigation';
import React from 'react';

type NavItem = {
    href: string;
    icon: React.ElementType;
    label: string;
};

const principalNavItems: NavItem[] = [
  { href: '/principal/dashboard', icon: Home, label: 'Home' },
  { href: '/principal/departments', icon: BarChart3, label: 'Departments' },
  { href: '/principal/proxy-alerts', icon: ShieldAlert, label: 'Alerts' },
  { href: '/principal/approvals', icon: CheckSquare, label: 'Approvals' },
  { href: '/principal/reports', icon: FileText, label: 'Reports' },
];

const deanNavItems: NavItem[] = [
  { href: '/dean/dashboard', icon: TrendingUp, label: 'Overview' },
  { href: '/dean/defaulters', icon: UserX, label: 'Defaulters' },
  { href: '/dean/eligibility', icon: GraduationCap, label: 'Eligibility' },
  { href: '/dean/approvals', icon: CheckSquare, label: 'Requests' },
  { href: '/dean/reports', icon: FileText, label: 'Reports' },
];

const hodNavItems: NavItem[] = [
  { href: '/hod/dashboard', icon: Home, label: 'Home' },
  { href: '/hod/faculty', icon: Users, label: 'Faculty' },
  { href: '/hod/students', icon: GraduationCap, label: 'Students' },
  { href: '/hod/alerts', icon: ShieldAlert, label: 'Alerts' },
  { href: '/hod/reports', icon: FileText, label: 'Reports' },
];

const mdNavItems: NavItem[] = [
    { href: '/md/dashboard', icon: TrendingUp, label: 'Overview' },
    { href: '/md/reports', icon: FileText, label: 'Reports' },
    { href: '/md/broadcast', icon: Megaphone, label: 'Broadcast' },
];

const professorNavItems: NavItem[] = [
  { href: '/professor/dashboard', icon: Home, label: 'Dashboard' },
  { href: '/professor/analytics', icon: BarChart3, label: 'Dept. Analytics' },
  { href: '/professor/faculty', icon: Users, label: 'Dept. Faculty' },
  { href: '/professor/students', icon: GraduationCap, label: 'Dept. Students' },
  { href: '/professor/approvals', icon: CheckSquare, label: 'Approvals' },
];

const commonAdminItems: NavItem[] = [
    { href: '/admin/users', icon: Users, label: 'User Management' },
    { href: '/admin/timetable', icon: Calendar, label: 'Master Timetable' },
    { href: '/admin/sessions', icon: Monitor, label: 'Live Sessions' },
    { href: '/admin/diagnostics', icon: SlidersHorizontal, label: 'Diagnostics' },
];


function DesktopSidebar({ userDesignation, userRole }: { userDesignation: string, userRole: string }) {
  const pathname = usePathname();

  const getNavItems = (): NavItem[] => {
    // This switch now handles all roles and designations to select the correct nav items.
    if (userRole === 'admin') {
        switch (userDesignation) {
            case 'Principal':
                return principalNavItems;
            case 'Dean':
                return deanNavItems;
            case 'HOD':
                return hodNavItems;
            case 'Managing Director':
                return mdNavItems;
            default: // A generic admin gets a comprehensive set of links
                return [
                    { href: '/admin/dashboard', icon: Home, label: 'Home' },
                     ...commonAdminItems,
                ];
        }
    } else if (userRole === 'faculty') {
         switch (userDesignation) {
            case 'Professor':
                return professorNavItems;
            // Add cases for other faculty designations here if they have unique sidebars
            // case 'Associate Professor':
            //     return associateProfessorNavItems;
            default:
                // Fallback for general faculty
                return []; // No desktop sidebar for general faculty
        }
    }
    return [];
  };
  
  const navItems = getNavItems();
  
  // No sidebar for roles that don't have specific desktop navigation defined.
  if (navItems.length === 0) {
      return null;
  }
  
  const dashboardLink = navItems[0].href;

  return (
    <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
            <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                <Link href={dashboardLink} className="flex items-center gap-2 font-semibold">
                    <School className="h-6 w-6" />
                    <span>AttendSpark</span>
                </Link>
            </div>
            <div className="flex-1 overflow-y-auto">
                <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
                    <p className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">{userDesignation} Menu</p>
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
  // Determine if a sidebar should be shown.
  // We hide it for general faculty to give more space, as their primary navigation is the bottom bar.
  const showDesktopSidebar = userRole === 'admin' || userDesignation === 'Professor' || userDesignation === 'Dean' || userDesignation === 'HOD' || userDesignation === 'Managing Director';
  
  if (!userRole) {
      return <div className="flex items-center justify-center min-h-screen">Access Denied</div>;
  }
  
  return (
    <div className={cn("grid min-h-screen w-full", showDesktopSidebar && "md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]")}>
      {showDesktopSidebar && <DesktopSidebar userDesignation={userDesignation} userRole={userRole} />}
      <div className="flex flex-col">
        <main className="flex-1 overflow-y-auto">{children}</main>
        {/* BottomNavigation is now independent and has its own logic */}
        <BottomNavigation />
      </div>
    </div>
  );
}
