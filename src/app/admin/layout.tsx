
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Users, Calendar, BarChart3, ShieldAlert, Monitor, Settings, User, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import BottomNavigation from '@/components/BottomNavigation';

const navItems = [
  { href: '/admin/dashboard', icon: Home, label: 'Dashboard' },
  { href: '/admin/users', icon: Users, label: 'User Management' },
  { href: '/admin/timetable', icon: Calendar, label: 'Master Timetable' },
  { href: '/admin/analytics', icon: BarChart3, label: 'Campus Analytics' },
  { href: '/admin/proxy-alerts', icon: ShieldAlert, label: 'Proxy Alerts' },
  { href: '/admin/sessions', icon: Monitor, label: 'Live Sessions' },
  { href: '/admin/anti-proxy', icon: Settings, label: 'Anti-Proxy Engine' },
  { href: '/admin/profile', icon: User, label: 'My Profile' },
];

function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-2">
      {navItems.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
            pathname === item.href && 'bg-muted text-primary'
          )}
        >
          <item.icon className="h-4 w-4" />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/admin/dashboard" className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="h-6 w-6" />
              <span className="">AttendSpark Admin</span>
            </Link>
          </div>
          <div className="flex-1">
            <SidebarNav />
          </div>
           <div className="mt-auto p-4">
             <Button variant="outline" size="sm" onClick={() => router.push('/')} className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Role Selection
            </Button>
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">{children}</main>
        <BottomNavigation />
      </div>
    </div>
  );
}
