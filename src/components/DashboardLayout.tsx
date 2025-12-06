
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
    Home, Users, Calendar, BarChart3, ShieldAlert, Monitor, SlidersHorizontal, 
    FileText, CheckSquare, TrendingUp, Megaphone, UserX, GraduationCap, School, MessageSquare, User, LogOut, BookOpen, Banknote
} from 'lucide-react';
import { cn } from '@/lib/utils';
import BottomNavigation from '@/components/BottomNavigation';
import React from 'react';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuItem } from './ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useAuth, useUser } from '@/firebase';
import { signOut } from 'firebase/auth';

type NavItem = {
    href: string;
    icon: React.ElementType;
    label: string;
};

// Centralized navigation configuration. This is now the single source of truth.
const navItemConfig: Record<string, NavItem[]> = {
    Principal: [
      { href: '/principal/dashboard', icon: Home, label: 'Home' },
      { href: '/principal/departments', icon: BarChart3, label: 'Departments' },
      { href: '/chat', icon: MessageSquare, label: 'Chat Command' },
      { href: '/principal/sessions', icon: Monitor, label: 'Live Sessions' },
      { href: '/principal/proxy-alerts', icon: ShieldAlert, label: 'Alerts' },
      { href: '/principal/approvals', icon: CheckSquare, label: 'Approvals' },
      { href: '/principal/audit-log', icon: BookOpen, label: 'Audit Log'},
      { href: '/principal/reports', icon: FileText, label: 'Reports' },
    ],
    Dean: [
      { href: '/dean/dashboard', icon: TrendingUp, label: 'Overview' },
      { href: '/dean/defaulters', icon: UserX, label: 'Defaulters' },
      { href: '/chat', icon: MessageSquare, label: 'Messages' },
      { href: '/dean/eligibility', icon: GraduationCap, label: 'Eligibility' },
      { href: '/dean/approvals', icon: CheckSquare, label: 'Requests' },
    ],
    HOD: [
      { href: '/hod/dashboard', icon: Home, label: 'Home' },
      { href: '/hod/timetable', icon: Calendar, label: 'Timetable' },
      { href: '/hod/faculty', icon: Users, label: 'Faculty' },
      { href: '/hod/students', icon: GraduationCap, label: 'Students' },
      { href: '/hod/alerts', icon: ShieldAlert, label: 'Alerts' },
      { href: '/hod/reports', icon: FileText, label: 'Reports' },
    ],
    'Managing Director': [
        { href: '/md/dashboard', icon: TrendingUp, label: 'Overview' },
        { href: '/md/reports', icon: FileText, label: 'Reports' },
        { href: '/chat', icon: MessageSquare, label: 'Messages' },
        { href: '/md/broadcast', icon: Megaphone, label: 'Broadcast' },
    ],
    Professor: [
      { href: '/professor/dashboard', icon: Home, label: 'Dashboard' },
      { href: '/professor/analytics', icon: BarChart3, label: 'Dept. Analytics' },
       { href: '/chat', icon: MessageSquare, label: 'Messages' },
      { href: '/professor/faculty', icon: Users, label: 'Dept. Faculty' },
      { href: '/professor/students', icon: GraduationCap, label: 'Dept. Students' },
      { href: '/professor/approvals', icon: CheckSquare, label: 'Approvals' },
    ],
    'Accounts Clerk': [
        { href: '/admin/dashboard', icon: Home, label: 'Fee Dashboard' },
        { href: '/admin/users', icon: Users, label: 'User Management' },
        { href: '/admin/fee-plans', icon: Banknote, label: 'Fee Plans'},
        { href: '/admin/invoices', icon: BookOpen, label: 'Fee Invoices' },
        { href: '/chat', icon: MessageSquare, label: 'Chat' },
    ],
    admin: [ // Generic admin fallback
        { href: '/admin/dashboard', icon: Home, label: 'Fee Dashboard' },
        { href: '/admin/users', icon: Users, label: 'User Management' },
        { href: '/admin/fee-plans', icon: Banknote, label: 'Fee Plans'},
        { href: '/admin/invoices', icon: BookOpen, label: 'Fee Invoices' },
        { href: '/admin/timetable', icon: Calendar, label: 'Master Timetable' },
        { href: '/admin/sessions', icon: Monitor, label: 'Live Sessions' },
        { href: '/admin/diagnostics', icon: SlidersHorizontal, label: 'Diagnostics' },
        { href: '/chat', icon: MessageSquare, label: 'Messages' },
    ],
     student: [
        { href: '/student/dashboard', icon: Home, label: 'Home' },
        { href: '/student/timetable', icon: Calendar, label: 'Classes' },
        { href: '/student/fees', icon: Banknote, label: 'My Fees' },
        { href: '/student/profile', icon: User, label: 'Profile' },
    ],
    faculty: [
        { href: '/faculty/dashboard', icon: Home, label: 'Dashboard' },
        { href: '/faculty/timetable', icon: Calendar, label: 'Timetable' },
        { href: '/chat', icon: MessageSquare, label: 'Messages' },
        { href: '/faculty/analytics', icon: BarChart3, label: 'Analytics' },
        { href: '/faculty/profile', icon: User, label: 'Profile' },
    ],
};

const getInitials = (name: string | null | undefined): string => {
    if (!name) return '??';
    const names = name.split(' ');
    if (names.length > 1) {
        return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
};

function DesktopSidebar({ navItems, userDesignation }: { navItems: NavItem[], userDesignation: string }) {
  const pathname = usePathname();
  const dashboardLink = navItems.length > 0 ? navItems[0].href : '/';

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
                                (pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`))) && 'bg-muted text-primary'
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

function Header({ userDesignation, userRole }: { userDesignation: string, userRole: string }) {
    const { user } = useUser();
    const router = useRouter();
    const auth = useAuth();
    const pathname = usePathname();

    const handleLogout = () => {
        if (!auth) return;
        signOut(auth).then(() => {
            router.push('/login');
        });
    }

    const getProfileLink = () => {
        const segments = pathname.split('/');
        if(segments.length > 1 && segments[1]) {
            return `/${segments[1]}/profile`;
        }
        return `/${userRole}/profile`; // Fallback
    }
    
    const profileLink = getProfileLink();

    return (
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-6">
            <div className="w-full flex-1">
                 <h1 className="text-lg font-semibold md:text-xl capitalize hidden md:block">{userDesignation}</h1>
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="secondary" size="icon" className="rounded-full">
                        <Avatar>
                            {user?.photoURL && <AvatarImage src={user.photoURL} alt={user.displayName || 'User'} />}
                            <AvatarFallback>{getInitials(user?.displayName || userDesignation)}</AvatarFallback>
                        </Avatar>
                        <span className="sr-only">Toggle user menu</span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuLabel>
                        <p>{user?.displayName}</p>
                        <p className="text-xs text-muted-foreground font-normal">{user?.email}</p>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                        <Link href={profileLink}><User className="mr-2 h-4 w-4"/>My Profile</Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                        <LogOut className="mr-2 h-4 w-4"/>
                        Logout
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </header>
    )
}

const isDesktopRole = (userDesignation: string) => {
    return ['Principal', 'Dean', 'HOD', 'Managing Director', 'Professor', 'Accounts Clerk', 'admin'].includes(userDesignation);
};

export default function DashboardLayout({ children, userDesignation, userRole }: { children: React.ReactNode, userDesignation: string, userRole: string }) {
  
  if (!userRole) {
      return <div className="flex items-center justify-center min-h-screen">Access Denied</div>;
  }
  
  // Determine which nav items to use based on designation, falling back to role.
  const navItems = navItemConfig[userDesignation] || navItemConfig[userRole] || [];
  const showSidebar = isDesktopRole(userDesignation);
  
  return (
    <div className={cn("grid min-h-screen w-full", showSidebar && "md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]")}>
      {showSidebar && <DesktopSidebar navItems={navItems} userDesignation={userDesignation} />}
      <div className="flex flex-col">
        {showSidebar && <Header userDesignation={userDesignation} userRole={userRole} />}
        {children}
        <BottomNavigation />
      </div>
    </div>
  );
}
