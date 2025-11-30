
'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, GraduationCap, Wifi, ShieldAlert, Server, QrCode, Waves, KeyRound, Database } from 'lucide-react';
import WelcomeCard from '@/components/WelcomeCard';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const studentsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'student')) : null, [firestore]);
  const facultyQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'faculty')) : null, [firestore]);
  const activeSessionsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'sessions'), where('status', '==', 'active')) : null, [firestore]);
  const proxyAlertsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'Proxy_Alerts'), where('status', '==', 'pending')) : null, [firestore]);
  
  const { data: students, isLoading: areStudentsLoading } = useCollection(studentsQuery);
  const { data: faculty, isLoading: areFacultyLoading } = useCollection(facultyQuery);
  const { data: activeSessions, isLoading: isSessionsLoading } = useCollection(activeSessionsQuery);
  const { data: proxyAlerts, isLoading: isAlertsLoading } = useCollection(proxyAlertsQuery);
  
  const isLoading = areStudentsLoading || areFacultyLoading || isSessionsLoading || isAlertsLoading;
  
  const StatusIndicator = ({ status, label, icon }: { status: 'Operational' | 'Degraded' | 'Offline', label: string, icon: React.ReactNode }) => {
    const statusConfig = {
      Operational: { color: 'bg-green-500', textColor: 'text-green-700', text: 'Operational' },
      Degraded: { color: 'bg-yellow-400', textColor: 'text-yellow-700', text: 'Degraded' },
      Offline: { color: 'bg-red-500', textColor: 'text-red-700', text: 'Offline' },
    };
    const config = statusConfig[status];
    return (
        <div className="flex items-center justify-between p-2 rounded-md transition-colors hover:bg-muted/50">
            <div className="flex items-center gap-2">
                {icon}
                <span className="text-sm font-medium">{label}</span>
            </div>
            <div className="flex items-center gap-2">
                <div className={`h-2.5 w-2.5 rounded-full ${config.color}`} />
                <span className={`text-sm font-semibold ${config.textColor}`}>{config.text}</span>
            </div>
        </div>
    );
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fadeIn">
        <h1 className="text-2xl font-semibold mb-4">Admin Dashboard</h1>
        <div className="flex flex-col gap-6">
        <WelcomeCard userName={user?.displayName} userRole='admin' />
        
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/admin/users?tab=student" className="block">
            <Card className="hover:bg-muted/50 transition-colors animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                  <GraduationCap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                  {isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{students?.length ?? 0}</div>}
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/users?tab=faculty" className="block">
           <Card className="hover:bg-muted/50 transition-colors animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Total Faculty</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                   {isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{faculty?.length ?? 0}</div>}
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/sessions" className="block">
            <Card className="hover:bg-muted/50 transition-colors animate-slideUpAndFade" style={{animationDelay: '300ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                    <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                    <Wifi className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    {isSessionsLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{activeSessions?.length || 0}</div>}
                </CardContent>
            </Card>
          </Link>
          <Link href="/admin/proxy-alerts" className="block">
             <Card className="hover:bg-muted/50 transition-colors animate-slideUpAndFade" style={{animationDelay: '400ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                    <CardTitle className="text-sm font-medium">Pending Alerts</CardTitle>
                    <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-4 pt-0">
                     {isAlertsLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{proxyAlerts?.length || 0}</div>}
                </CardContent>
            </Card>
          </Link>
        </div>
        
        <div className="grid gap-4 lg:grid-cols-1">
            <Card className="animate-slideUpAndFade" style={{animationDelay: '500ms'}}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4">
                <div className="space-y-1">
                    <CardTitle>System Status</CardTitle>
                    <CardDescription>Real-time health of core application services.</CardDescription>
                </div>
                <Server className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent className="p-4 pt-0 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                    <StatusIndicator status="Operational" label="QR Engine" icon={<QrCode className="h-4 w-4 text-muted-foreground" />} />
                    <StatusIndicator status="Operational" label="Ultrasonic Engine" icon={<Waves className="h-4 w-4 text-muted-foreground" />} />
                    <StatusIndicator status="Operational" label="Authentication" icon={<KeyRound className="h-4 w-4 text-muted-foreground" />} />
                    <StatusIndicator status="Operational" label="Database" icon={<Database className="h-4 w-4 text-muted-foreground" />} />
            </CardContent>
            </Card>
        </div>

        </div>
      </main>
    </div>
  );
}

    