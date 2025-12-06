
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
    Home, Users, Calendar, BarChart3, ShieldAlert, Monitor, 
    FileText, CheckSquare, TrendingUp, UserX, GraduationCap, User, LogOut, Banknote, History, FileInput, CalendarCheck, Briefcase, Landmark, MessageSquare, Megaphone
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
      { href: '/principal/sessions', icon: Monitor, label: 'Live Sessions' },
      { href: '/principal/approvals', icon: CheckSquare, label: 'Approvals' },
      { href: '/principal/proxy-alerts', icon: ShieldAlert, label: 'Alerts' },
      { href: '/principal/reports', icon: FileText, label: 'Reports' },
      { href: '/principal/users', icon: Users, label: 'Users' },
      { href: '/principal/timetable', icon: Calendar, label: 'Timetable' },
      { href: '/principal/chat', icon: MessageSquare, label: 'Chat' },
    ],
    Dean: [
      { href: '/dean/dashboard', icon: TrendingUp, label: 'Overview' },
      { href: '/dean/defaulters', icon: UserX, label: 'Defaulters' },
      { href: '/dean/approvals', icon: CheckSquare, label: 'Requests' },
      { href: '/dean/reports', icon: FileText, label: 'Reports' },
      { href: '/dean/profile', icon: User, label: 'Profile' },
    ],
    HOD: [
      { href: '/hod/dashboard', icon: Home, label: 'Home' },
      { href: '/hod/timetable', icon: CalendarCheck, label: 'Timetable' },
      { href: '/hod/faculty', icon: Briefcase, label: 'Faculty' },
      { href: '/hod/students', icon: GraduationCap, label: 'Students' },
      { href: '/hod/alerts', icon: ShieldAlert, label: 'Alerts' },
    ],
    'Accounts Clerk': [
        { href: '/admin/dashboard', icon: Home, label: 'Home' },
        { href: '/admin/fee-plans', icon: Banknote, label: 'Fee Plans'},
        { href: '/admin/invoices', icon: FileText, label: 'Invoices' },
        { href: '/admin/offline-payment', icon: FileInput, label: 'Offline' },
        { href: '/admin/ledger', icon: History, label: 'Ledger' },
    ],
    'Managing Director': [
        { href: '/md/dashboard', icon: TrendingUp, label: 'Summary' },
        { href: '/md/reports', icon: BarChart3, label: 'Reports' },
        { href: '/md/broadcast', icon: Megaphone, label: 'Broadcast' },
        { href: '/md/chat', icon: MessageSquare, label: 'Messages' },
    ],
    admin: [ // Fallback for generic admin
        { href: '/admin/dashboard', icon: Home, label: 'Fee Dashboard' },
        { href: '/admin/users', icon: Users, label: 'Users' },
        { href: '/admin/fee-plans', icon: Banknote, label: 'Fee Plans'},
        { href: '/admin/invoices', icon: FileText, label: 'Fee Invoices' },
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
                    <Landmark className="h-6 w-6" />
                    <span className="font-bold">AttendSpark ✨</span>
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

function Header({ userDesignation }: { userDesignation: string }) {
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
        return '/'; // Fallback
    }
    
    const profileLink = getProfileLink();

    return (
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-6 sticky top-0 z-40">
            <div className="w-full flex-1">
                 <h1 className="text-lg font-semibold md:text-xl">AttendSpark ✨</h1>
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
                        <p className="text-xs text-muted-foreground font-normal">{userDesignation}</p>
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

export default function DashboardLayout({ children, userDesignation, userRole }: { children: React.ReactNode, userDesignation: string, userRole: string }) {
  
  if (!userRole) {
      return <div className="flex items-center justify-center min-h-screen">Access Denied</div>;
  }
  
  const navItems = navItemConfig[userDesignation] || navItemConfig[userRole] || [];
  
  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <DesktopSidebar navItems={navItems} userDesignation={userDesignation} />
      <div className="flex flex-col">
        <Header userDesignation={userDesignation} />
        {children}
        <BottomNavigation />
      </div>
    </div>
  );
}
