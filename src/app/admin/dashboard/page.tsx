
'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFirestore, useCollection } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, BarChart3, CalendarDays, User as UserIcon, GraduationCap, ArrowLeft, ShieldAlert, Wifi, Server, Shield, Settings, Monitor } from 'lucide-react';
import WelcomeCard from '@/components/WelcomeCard';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function AdminDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  
  const usersQuery = useMemo(() => firestore ? collection(firestore, 'users') : null, [firestore]);
  const activeSessionsQuery = useMemo(() => firestore ? query(collection(firestore, 'sessions'), where('status', '==', 'active')) : null, [firestore]);
  const proxyAlertsQuery = useMemo(() => firestore ? query(collection(firestore, 'Proxy_Alerts'), where('status', '==', 'pending')) : null, [firestore]);
  
  const { data: users, isLoading: isUsersLoading } = useCollection(usersQuery);
  const { data: activeSessions, isLoading: isSessionsLoading } = useCollection(activeSessionsQuery);
  const { data: proxyAlerts, isLoading: isAlertsLoading } = useCollection(proxyAlertsQuery);

  const studentCount = useMemo(() => users?.filter(u => u.role === 'student').length || 0, [users]);
  const facultyCount = useMemo(() => users?.filter(u => u.role === 'faculty').length || 0, [users]);
  
  const isLoading = isUsersLoading || isSessionsLoading || isAlertsLoading;

  const mockUser = {
    displayName: 'Admin',
    role: 'admin' as const
  }
  
  const StatusIndicator = ({ status, label }: { status: 'Operational' | 'Degraded' | 'Offline', label: string }) => {
    const statusConfig = {
      Operational: { color: 'bg-green-500', text: 'Operational' },
      Degraded: { color: 'bg-yellow-500', text: 'Degraded' },
      Offline: { color: 'bg-red-500', text: 'Offline' },
    };
    const config = statusConfig[status];
    return (
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${config.color}`} />
                <span className="text-sm font-medium">{label}</span>
            </div>
            <span className="text-sm text-muted-foreground">{config.text}</span>
        </div>
    );
};

  const managementLinks = [
    { href: "/admin/users", icon: <Users className="h-4 w-4 text-muted-foreground" />, title: "User Management", desc: "Oversee all student, faculty, and admin accounts.", delay: "300ms" },
    { href: "/admin/timetable", icon: <CalendarDays className="h-4 w-4 text-muted-foreground" />, title: "Master Timetable", desc: "Manage the weekly class schedule for the institution.", delay: "400ms" },
    { href: "/admin/analytics", icon: <BarChart3 className="h-4 w-4 text-muted-foreground" />, title: "Campus Analytics", desc: "View campus-wide attendance statistics and trends.", delay: "500ms" },
    { href: "/admin/proxy-alerts", icon: <Shield className="h-4 w-4 text-muted-foreground" />, title: "Proxy Alerts", desc: "Review and act on suspicious activity.", delay: "600ms" },
    { href: "/admin/sessions", icon: <Monitor className="h-4 w-4 text-muted-foreground" />, title: "Live Session Monitoring", desc: "Oversee all active attendance sessions in real-time.", delay: "700ms" },
    { href: "/admin/anti-proxy", icon: <Settings className="h-4 w-4 text-muted-foreground" />, title: "Anti-Proxy Engine", desc: "Fine-tune the security and detection parameters.", delay: "800ms" },
  ]

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-6 animate-fadeIn">
        <Button variant="outline" size="sm" onClick={() => router.push('/')} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Role Selection
        </Button>
        <div className="flex flex-col gap-4">
        <WelcomeCard userName={mockUser.displayName} userRole={mockUser.role} />
        
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                  <GraduationCap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{studentCount}</div>
              </CardContent>
          </Card>
           <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Total Faculty</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{facultyCount}</div>
              </CardContent>
          </Card>
          <Link href="/admin/sessions">
            <Card className="hover:bg-muted/50 transition-colors">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                    <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                    <Wifi className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <div className="text-2xl font-bold">{activeSessions?.length || 0}</div>
                </CardContent>
            </Card>
          </Link>
          <Link href="/admin/proxy-alerts">
             <Card className="hover:bg-muted/50 transition-colors">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                    <CardTitle className="text-sm font-medium">Pending Alerts</CardTitle>
                    <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <div className="text-2xl font-bold">{proxyAlerts?.length || 0}</div>
                </CardContent>
            </Card>
          </Link>
        </div>
        
        <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '100ms'}}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 pt-0 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                <StatusIndicator status="Operational" label="QR Engine" />
                <StatusIndicator status="Operational" label="Ultrasonic Engine" />
          </CardContent>
        </Card>

        <div>
          <h2 className="text-lg font-semibold tracking-tight my-4">Management</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {managementLinks.map(link => (
              <Link href={link.href} key={link.href} className="block">
                <Card className="animate-slideUpAndFade h-full hover:bg-muted/50 transition-colors" style={{animationDelay: link.delay}}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                    <CardTitle className="text-sm font-medium">{link.title}</CardTitle>
                    {link.icon}
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <CardDescription>
                      {link.desc}
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
        </div>
      </main>
    </div>
  );
}
