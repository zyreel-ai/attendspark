
'use client';

import { useRouter } from 'next/navigation';
import WelcomeCard from '@/components/WelcomeCard';
import { useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users } from 'lucide-react';


export default function DeanDashboard() {
  const router = useRouter();
  const { user } = useUser();

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fadeIn">
        <h1 className="text-2xl font-semibold mb-4">Dean's Dashboard</h1>
        <div className="flex flex-col gap-6">
            <WelcomeCard userName={user?.displayName} userRole='admin' />

             <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                <CardHeader>
                    <CardTitle>Academic Integrity Overview</CardTitle>
                    <CardDescription>Monitor student attendance trends and exam eligibility.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Students Below 75%</CardTitle>
                                <Users className="h-4 w-4 text-destructive" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-destructive">0</div>
                                <p className="text-xs text-muted-foreground">At risk of ineligibility</p>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Pending Corrections</CardTitle>
                                 <Users className="h-4 w-4 text-yellow-600" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-yellow-600">0</div>
                                 <p className="text-xs text-muted-foreground">Academic requests</p>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Today's Proxy Alerts</CardTitle>
                                 <Users className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">0</div>
                                 <p className="text-xs text-muted-foreground">Suspicious activities detected</p>
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>

        </div>
      </main>
    </div>
  );
}
