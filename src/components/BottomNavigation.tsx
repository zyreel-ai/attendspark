'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
    Home, CalendarCheck, UserCircle, Users, ShieldAlert, Settings, Calendar, User,
    BarChart3, Monitor, SlidersHorizontal, Lock, Book, MapPin, Award, School, 
    FileText, CheckSquare, TrendingUp, Megaphone, UserX, GraduationCap, Clock,
    ClipboardCheck, GitBranch, Layers, BookOpen, HardDrive, Files, MessageSquare,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Skeleton } from './ui/skeleton';

interface UserProfile {
    designation?: string;
    role?: string;
}

const principalNavItems = [
    { href: '/principal/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
    { href: '/principal/departments', icon: <BarChart3 className="h-5 w-5" />, label: 'Departments' },
    { href: '/principal/proxy-alerts', icon: <ShieldAlert className="h-5 w-5" />, label: 'Alerts' },
    { href: '/principal/approvals', icon: <CheckSquare className="h-5 w-5" />, label: 'Approvals' },
    { href: '/principal/reports', icon: <FileText className="h-5 w-5" />, label: 'Reports' },
];

const deanNavItems = [
    { href: '/dean/dashboard', icon: <TrendingUp className="h-5 w-5" />, label: 'Overview' },
    { href: '/dean/defaulters', icon: <UserX className="h-5 w-5" />, label: 'Defaulters' },
    { href: '/dean/eligibility', icon: <GraduationCap className="h-5 w-5" />, label: 'Eligibility' },
    { href: '/dean/approvals', icon: <CheckSquare className="h-5 w-5" />, label: 'Requests' },
    { href: '/dean/reports', icon: <FileText className="h-5 w-5" />, label: 'Reports' },
];

const hodNavItems = [
    { href: '/hod/dashboard', icon: <Home className="h-5 w-5" />, label: 'Home' },
    { href: '/hod/faculty', icon: <Users className="h-5 w-5" />, label: 'Faculty' },
    { href: '/hod/students', icon: <GraduationCap className="h-5 w-5" />, label: 'Students' },
    { href: '/hod/alerts', icon: <ShieldAlert className="h-5 w-5" />, label: 'Alerts' },
    { href: '/hod/reports', icon: <FileText className="h-5 w-5" />, label: 'Reports' },
];

const mdNavItems = [
    { href: '/md/dashboard', icon: <TrendingUp className="h-5 w-5" />, label: 'Overview' },
    { href: '/md/reports', icon: <FileText className="h-5 w-5" />, label: 'Reports' },
    { href: '/md/broadcast', icon: <Megaphone className="h-5 w-5" />, label: 'Broadcast' },
];

const professorNavItems = [
    { href: '/professor/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/professor/analytics', icon: <BarChart3 className="h-5 w-5" />, label: 'Attendance' },
    { href: '/professor/faculty', icon: <Users className="h-5 w-5" />, label: 'Logs' },
    { href: '/professor/approvals', icon: <CheckSquare className="h-5 w-5" />, label: 'Approvals' },
    { href: '/professor/students', icon: <FileText className="h-5 w-5" />, label: 'Reports' },
];

const associateProfessorNavItems = [
    { href: '/faculty/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/faculty/timetable', icon: <Layers className="h-5 w-5" />, label: 'Years' },
    { href: '/faculty/analytics', icon: <CheckSquare className="h-5 w-5" />, label: 'Requests' },
    { href: '/faculty/profile', icon: <BookOpen className="h-5 w-5" />, label: 'Subjects' },
    { href: '/faculty/reports', icon: <FileText className="h-5 w-5" />, label: 'Reports' },
];

const assistantProfessorNavItems = [
    { href: '/faculty/dashboard', icon: <Clock className="h-5 w-5" />, label: 'Today' },
    { href: '/faculty/attendance', icon: <BarChart3 className="h-5 w-5" />, label: 'Attendance' },
    { href: '/faculty/timetable', icon: <Calendar className="h-5 w-5" />, label: 'Classes' },
    { href: '/faculty/approvals', icon: <CheckSquare className="h-5 w-5" />, label: 'Requests' },
    { href: '/faculty/analytics', icon: <FileText className="h-5 w-5" />, label: 'Summary' },
];

const lecturerNavItems = [
    { href: '/faculty/timetable', icon: <Calendar className="h-5 w-5" />, label: 'Classes' },
    { href: '/faculty/attendance', icon: <BarChart3 className="h-5 w-5" />, label: 'Attendance' },
    { href: '/faculty/students', icon: <Users className="h-5 w-5" />, label: 'Students' },
];

const classInchargeNavItems = [
    { href: '/faculty/dashboard', icon: <School className="h-5 w-5" />, label: 'My Class' },
    { href: '/faculty/students', icon: <Users className="h-5 w-5" />, label: 'Students' },
    { href: '/faculty/defaulters', icon: <UserX className="h-5 w-5" />, label: 'Defaulters' },
    { href: '/faculty/reports', icon: <FileText className="h-5 w-5" />, label: 'Reports' },
];

const coordinatorNavItems = [
    { href: '/admin/diagnostics', icon: <ClipboardCheck className="h-5 w-5" />, label: 'Validation' },
    { href: '/admin/logs', icon: <Files className="h-5 w-5" />, label: 'Logs' },
    { href: '/admin/anti-proxy', icon: <HardDrive className="h-5 w-5" />, label: 'Devices' },
    { href: '/admin/analytics', icon: <FileText className="h-5 w-5" />, label: 'Consolidation' },
];

const studentNavItems = [
    { href: '/student/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/student/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
    { href: '/student/attendance', icon: <ShieldAlert className="h-5 w-5" />, label: 'Scanner' },
    { href: '/student/profile', icon: <UserCircle className="h-5 w-5" />, label: 'Profile' },
];

const facultyNavItems = [
    { href: '/faculty/dashboard', icon: <Home className="h-5 w-5" />, label: 'Dashboard' },
    { href: '/faculty/timetable', icon: <CalendarCheck className="h-5 w-5" />, label: 'Timetable' },
    { href: '/chat', icon: <MessageSquare className="h-5 w-5" />, label: 'Messages' },
    { href: '/faculty/analytics', icon: <BarChart3 className="h-5 w-5" />, label: 'Analytics' },
    { href: '/faculty/profile', icon: <UserCircle className="h-5 w-5" />, label: 'Profile' },
];


export default function BottomNavigation() {
    const pathname = usePathname();
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'users', user.uid);
    }, [firestore, user]);
    
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

    const getRoleFromPath = () => {
        if (pathname.startsWith('/student')) return 'student';
        if (pathname.startsWith('/faculty') || pathname.startsWith('/professor')) return 'faculty';
        if (pathname.startsWith('/admin') || pathname.startsWith('/principal') || pathname.startsWith('/dean') || pathname.startsWith('/hod') || pathname.startsWith('/md')) return 'admin';
        return null;
    }

    const roleType = getRoleFromPath();

    if (!roleType) {
        return null;
    }
    
    if (isUserLoading || isProfileLoading) {
        return (
             <div className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t bg-background/95 backdrop-blur-sm md:hidden h-16">
                 {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-full w-full" />)}
            </div>
        )
    }

    let navItems = [];
    if (roleType === 'student') {
        navItems = studentNavItems;
    } else if (roleType === 'faculty') {
        switch(userProfile?.designation) {
            case 'Professor':
                navItems = professorNavItems;
                break;
            case 'Associate Professor':
                 navItems = associateProfessorNavItems;
                 break;
            case 'Assistant Professor':
                 navItems = assistantProfessorNavItems;
                 break;
            case 'Lecturer':
                 navItems = lecturerNavItems;
                 break;
            case 'Class Incharge':
                navItems = classInchargeNavItems;
                break;
            default:
                navItems = facultyNavItems;
        }
    } else if (roleType === 'admin') {
         switch(userProfile?.designation) {
            case 'Principal':
                navItems = principalNavItems;
                break;
            case 'Dean':
                navItems = deanNavItems;
                break;
            case 'HOD':
                navItems = hodNavItems;
                break;
            case 'Managing Director':
                navItems = mdNavItems;
                break;
             case 'Department Attendance Coordinator':
                navItems = coordinatorNavItems;
                break;
            default:
                navItems = principalNavItems; // Fallback for a generic admin
        }
    }

    if (navItems.length === 0) return null;

    return (
        <div className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t bg-background/95 backdrop-blur-sm md:hidden">
            {navItems.map((item) => {
                const itemBaseHref = item.href.split('?')[0];
                const isActive = pathname === itemBaseHref || (itemBaseHref !== '/' && !itemBaseHref.endsWith('dashboard') && pathname.startsWith(itemBaseHref));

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

    