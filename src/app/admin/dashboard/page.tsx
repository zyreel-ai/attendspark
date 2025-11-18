
'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection } from '@/firebase';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, BarChart3, CalendarDays, User as UserIcon, GraduationCap, ArrowLeft, ShieldAlert, BadgeHelp, Wifi, Server, Shield } from 'lucide-react';
import WelcomeCard from '@/components/WelcomeCard';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function AdminDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  
  const usersQuery = useMemo(() => firestore ? collection(firestore, 'users') : null, [firestore]);
  const activeSessionsQuery = useMemo(() => firestore ? query(collection(firestore, 'sessions'), where('status', '==', 'active')) : null, [firestore]);
  const proxyAlertsQuery = useMemo(() => firestore ? collection(firestore, 'Proxy_Alerts') : null, [firestore]);
  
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
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                  <Wifi className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{activeSessions?.length || 0}</div>
              </CardContent>
          </Card>
           <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Proxy Alerts</CardTitle>
                  <ShieldAlert className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">{proxyAlerts?.length || 0}</div>
              </CardContent>
          </Card>
        </div>
        
        <div className="grid gap-4 md:grid-cols-2">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '100ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">System Status</CardTitle>
                <Server className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-2">
                    <StatusIndicator status="Operational" label="QR Engine" />
                    <StatusIndicator status="Operational" label="Ultrasonic Engine" />
              </CardContent>
            </Card>
             <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '200ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">Management Actions</CardTitle>
                <BadgeHelp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>
                  Manage users, schedules, and view analytics.
                </CardDescription>
              </CardContent>
            </Card>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/admin/users" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '300ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">User Management</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>
                  Oversee and assign roles to users.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/timetable" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '400ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">Class Timetable</CardTitle>
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>
                  Create and manage the weekly class schedule.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
           <Link href="/admin/analytics" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '500ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">Attendance Analytics</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>
                  View campus-wide attendance statistics.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/anti-proxy" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '600ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">Anti-Proxy Settings</CardTitle>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>
                  Monitor alerts and configure security parameters.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/profile" className="block hover:bg-muted/50 rounded-lg transition-colors">
            <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '700ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium">My Profile</CardTitle>
                <UserIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>
                  View and edit your profile information.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
        </div>
        </div>
      </main>
    </div>
  );
}
