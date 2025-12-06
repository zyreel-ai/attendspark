
'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
    Home, CalendarCheck, User, ShieldAlert, Banknote, Users, BarChart3, FileText, CheckSquare, TrendingUp, UserX, GraduationCap, History, FileInput, Monitor, Calendar, Briefcase, Megaphone
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Skeleton } from './ui/skeleton';

interface UserProfile {
    designation?: string;
    role?: string;
}

const navConfig: Record<string, { href: string; icon: React.ReactNode; label: string; }[]> = {
    student: [
        { href: '/student/home', icon: <Home className="h-5 w-5" />, label: 'Home' },
        { href: '/student/attendance', icon: <CheckSquare className="h-5 w-5" />, label: 'Attendance' },
        { href: '/student/fees', icon: <Banknote className="h-5 w-5" />, label: 'Fees' },
        { href: '/student/requests', icon: <FileText className="h-5 w-5" />, label: 'Requests' },
        { href: '/student/profile', icon: <User className="h-5 w-5" />, label: 'Profile' },
    ],
    faculty: [
        { href: '/faculty/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
        { href: '/faculty/timetable', icon: <Calendar className="h-5 w-5" />, label: 'Schedule' },
        { href: '/faculty/analytics', icon: <BarChart3 className="h-5 w-5" />, label: 'Analytics' },
        { href: '/faculty/reminders', icon: <Megaphone className="h-5 w-5" />, label: 'Reminders' },
        { href: '/faculty/profile', icon: <User className="h-5 w-5" />, label: 'Profile' },
    ],
    Professor: [ // Same as faculty but can be customized
        { href: '/faculty/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
        { href: '/faculty/timetable', icon: <Calendar className="h-5 w-5" />, label: 'Schedule' },
        { href: '/faculty/analytics', icon: <BarChart3 className="h-5 w-5" />, label: 'Analytics' },
        { href: '/faculty/reminders', icon: <Megaphone className="h-5 w-5" />, label: 'Reminders' },
        { href: '/faculty/profile', icon: <User className="h-5 w-5" />, label: 'Profile' },
    ],
    HOD: [
      { href: '/hod/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
      { href: '/hod/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
      { href: '/hod/faculty', icon: <Users className="h-5 w-5" />, label: 'Faculty' },
      { href: '/hod/students', icon: <GraduationCap className="h-5 w-5" />, label: 'Students' },
      { href: '/hod/profile', icon: <User className="h-5 w-5" />, label: 'Profile' },
    ],
    Dean: [
      { href: '/dean/dashboard', icon: <TrendingUp className="h-5 w-5" />, label: 'Overview' },
      { href: '/dean/defaulters', icon: <UserX className="h-5 w-5" />, label: 'Defaulters' },
      { href: '/dean/approvals', icon: <CheckSquare className="h-5 w-5" />, label: 'Requests' },
      { href: '/dean/reports', icon: <FileText className="h-5 w-5" />, label: 'Reports' },
      { href: '/dean/profile', icon: <User className="h-5 w-5" />, label: 'Profile' },
    ],
    Principal: [
        { href: '/principal/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
        { href: '/principal/sessions', icon: <Monitor className="h-5 w-5" />, label: 'Sessions' },
        { href: '/principal/approvals', icon: <CheckSquare className="h-5 w-5" />, label: 'Approvals' },
        { href: '/principal/proxy-alerts', icon: <ShieldAlert className="h-5 w-5" />, label: 'Alerts' },
        { href: '/principal/profile', icon: <User className="h-5 w-5" />, label: 'Profile' },
    ],
    'Accounts Clerk': [
        { href: '/admin/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
        { href: '/admin/fees', icon: <Banknote className="h-5 w-5" />, label: 'Fees'},
        { href: '/admin/offline-payment', icon: <FileInput className="h-5 w-5" />, label: 'Offline' },
        { href: '/admin/ledger', icon: <History className="h-5 w-5" />, label: 'Ledger' },
        { href: '/admin/fee-approvals', icon: <CheckSquare className="h-5 w-5" />, label: 'Approvals' },
    ],
    admin: [ // Fallback for generic admin
        { href: '/admin/dashboard', icon: <Home className="h-5 w-5" />, label: 'Fee Dashboard' },
        { href: '/admin/users', icon: <Users className="h-5 w-5" />, label: 'User Management' },
        { href: '/admin/fee-plans', icon: <Banknote className="h-5 w-5" />, label: 'Fee Plans'},
        { href: '/admin/invoices', icon: <FileText className="h-5 w-5" />, label: 'Fee Invoices' },
    ],
};

export default function BottomNavigation() {
    const pathname = usePathname();
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'users', user.uid);
    }, [firestore, user]);
    
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);
    
    // Only show on mobile
    const isMobile = true; // Simplified for this context, but in a real app would use a hook to check viewport

    // Don't render for public pages
    if (pathname.startsWith('/login') || pathname.startsWith('/register') || pathname.startsWith('/landing') || pathname === '/') {
        return null;
    }
    
    // Show skeleton while loading user profile
    if ((isUserLoading || isProfileLoading) && isMobile) {
        return (
             <div className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t bg-background/95 backdrop-blur-sm md:hidden h-16">
                 {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-full w-full" />)}
            </div>
        )
    }

    if (!userProfile) return null;
    
    // Determine the correct navigation set based on designation first, then role
    const navKey = (userProfile.designation && navConfig[userProfile.designation]) 
        ? userProfile.designation 
        : userProfile.role;

    const navItems = navKey ? navConfig[navKey] : null;

    // Don't render if no specific nav config is found
    if (!navItems || !isMobile) return null;

    return (
        <div className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t bg-background/95 backdrop-blur-sm md:hidden">
            {navItems.map((item) => {
                const itemBaseHref = item.href.split('?')[0];
                const isActive = pathname === itemBaseHref || pathname.startsWith(`${itemBaseHref}/`);

                return (
                    <Link
                    key={item.label}
                    href={item.href}
                    className={cn(
                        'flex flex-col items-center justify-center gap-1 p-2 h-16 w-full transition-colors',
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
