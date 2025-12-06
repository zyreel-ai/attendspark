'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
    Home, CalendarCheck, User, ShieldAlert, Banknote, Users, BarChart3, MessageSquare, Monitor, FileText, CheckSquare, TrendingUp, UserX, GraduationCap, Megaphone, BookOpen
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
        { href: '/student/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
        { href: '/student/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Classes' },
        { href: '/student/attendance', icon: <ShieldAlert className="h-5 w-5" />, label: 'Scanner' },
        { href: '/student/fees', icon: <Banknote className="h-5 w-5" />, label: 'My Fees' },
        { href: '/student/profile', icon: <User className="h-5 w-5" />, label: 'Profile' },
    ],
    faculty: [
        { href: '/faculty/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
        { href: '/faculty/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
        { href: '/chat', icon: <MessageSquare className="h-5 w-5" />, label: 'Messages' },
        { href: '/faculty/analytics', icon: <BarChart3 className="h-5 w-5" />, label: 'Analytics' },
        { href: '/faculty/profile', icon: <User className="h-5 w-5" />, label: 'Profile' },
    ],
    Principal: [
        { href: '/principal/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
        { href: '/principal/departments', icon: <BarChart3 className="h-5 w-5" />, label: 'Depts' },
        { href: '/chat', icon: <MessageSquare className="h-5 w-5" />, label: 'Chat' },
        { href: '/principal/sessions', icon: <Monitor className="h-5 w-5" />, label: 'Sessions' },
        { href: '/principal/reports', icon: <FileText className="h-5 w-5" />, label: 'Reports' },
    ],
    Dean: [
        { href: '/dean/dashboard', icon: <TrendingUp className="h-5 w-5" />, label: 'Overview' },
        { href: '/dean/defaulters', icon: <UserX className="h-5 w-5" />, label: 'Defaulters' },
        { href: '/chat', icon: <MessageSquare className="h-5 w-5" />, label: 'Chat' },
        { href: '/dean/eligibility', icon: <GraduationCap className="h-5 w-5" />, label: 'Eligibility' },
        { href: '/dean/approvals', icon: <CheckSquare className="h-5 w-5" />, label: 'Requests' },
    ],
    HOD: [
        { href: '/hod/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
        { href: '/hod/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
        { href: '/hod/faculty', icon: <Users className="h-5 w-5" />, label: 'Faculty' },
        { href: '/hod/students', icon: <GraduationCap className="h-5 w-5" />, label: 'Students' },
        { href: '/hod/alerts', icon: <ShieldAlert className="h-5 w-5" />, label: 'Alerts' },
    ],
    'Managing Director': [
        { href: '/md/dashboard', icon: <TrendingUp className="h-5 w-5" />, label: 'Overview' },
        { href: '/md/reports', icon: <FileText className="h-5 w-5" />, label: 'Reports' },
        { href: '/chat', icon: <MessageSquare className="h-5 w-5" />, label: 'Chat' },
        { href: '/md/broadcast', icon: <Megaphone className="h-5 w-5" />, label: 'Broadcast' },
        { href: '/md/profile', icon: <User className="h-5 w-5" />, label: 'Profile' },
    ],
    Professor: [
        { href: '/professor/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
        { href: '/professor/analytics', icon: <BarChart3 className="h-5 w-5" />, label: 'Analytics' },
        { href: '/chat', icon: <MessageSquare className="h-5 w-5" />, label: 'Chat' },
        { href: '/professor/faculty', icon: <Users className="h-5 w-5" />, label: 'Faculty' },
        { href: '/professor/approvals', icon: <CheckSquare className="h-5 w-5" />, label: 'Approvals' },
    ],
    'Accounts Clerk': [
        { href: '/admin/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
        { href: '/admin/users', icon: <Users className="h-5 w-5" />, label: 'Users' },
        { href: '/admin/courses', icon: <Banknote className="h-5 w-5" />, label: 'Fee Plans'},
        { href: '/admin/rooms', icon: <BookOpen className="h-5 w-5" />, label: 'Invoices' },
        { href: '/chat', icon: <MessageSquare className="h-5 w-5" />, label: 'Chat' },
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

    const isDesktopRole = (designation?: string) => {
        if (!designation) return false;
        return ['Principal', 'Dean', 'HOD', 'Managing Director', 'Professor', 'Accounts Clerk'].includes(designation);
    };

    if (isUserLoading || isProfileLoading) {
        return (
             <div className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t bg-background/95 backdrop-blur-sm md:hidden h-16">
                 {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-full w-full" />)}
            </div>
        )
    }

    if (!userProfile) return null;

    // Don't show bottom nav for desktop-first roles on larger screens
    if (isDesktopRole(userProfile.designation)) {
        return null;
    }
    
    const navKey = userProfile.designation && navConfig[userProfile.designation] 
        ? userProfile.designation 
        : userProfile.role;

    const navItems = navKey ? navConfig[navKey] : null;

    if (!navItems) return null;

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
