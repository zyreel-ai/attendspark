
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, Calendar, BarChart3, ShieldAlert, Monitor, Settings, User, SlidersHorizontal, Lock, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import BottomNavigation from '@/components/BottomNavigation';

const navItems = [
  { href: '/admin/dashboard', icon: Home, label: 'Dashboard' },
  { href: '/admin/users', icon: Users, label: 'Users' },
  { href: '/admin/timetable', icon: Calendar, label: 'Timetable' },
  { href: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/admin/proxy-alerts', icon: ShieldAlert, label: 'Alerts' },
  { href: '/admin/sessions', icon: Monitor, label: 'Live Sessions' },
];

function DesktopSidebar() {
  const pathname = usePathname();

  return (
    <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
            <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                <Link href="/admin/dashboard" className="flex items-center gap-2 font-semibold">
                    <ShieldAlert className="h-6 w-6" />
                    <span>AttendSpark Admin</span>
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
            <div className="mt-auto p-4 space-y-2">
                 <Link
                    href="/admin/anti-proxy"
                    className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                        pathname.startsWith('/admin/anti-proxy') && 'bg-muted text-primary'
                    )}
                    >
                    <Settings className="h-4 w-4" />
                    Anti-Proxy Engine
                </Link>
                <Link
                    href="/admin/diagnostics"
                    className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                        pathname.startsWith('/admin/diagnostics') && 'bg-muted text-primary'
                    )}
                    >
                    <SlidersHorizontal className="h-4 w-4" />
                    System Diagnostics
                </Link>
                <Link
                    href="/admin/logs"
                    className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                        pathname.startsWith('/admin/logs') && 'bg-muted text-primary'
                    )}
                    >
                    <FileText className="h-4 w-4" />
                    Logs & Diagnostics
                </Link>
                 <Link
                    href="/admin/security"
                    className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                        pathname.startsWith('/admin/security') && 'bg-muted text-primary'
                    )}
                    >
                    <Lock className="h-4 w-4" />
                    Privacy & Security
                </Link>
                 <Link
                    href="/admin/profile"
                    className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                        pathname.startsWith('/admin/profile') && 'bg-muted text-primary'
                    )}
                    >
                    <User className="h-4 w-4" />
                    My Profile
                </Link>
            </div>
        </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <DesktopSidebar />
      <div className="flex flex-col">
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">{children}</main>
        <BottomNavigation />
      </div>
    </div>
  );
}
