
'use client';

import { useRouter } from 'next/navigation';
import WelcomeCard from '@/components/WelcomeCard';
import { useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users } from 'lucide-react';


export default function ProfessorDashboard() {
  const router = useRouter();
  const { user } = useUser();

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fadeIn">
        <h1 className="text-2xl font-semibold mb-4">Professor's Dashboard</h1>
        <div className="flex flex-col gap-6">
            <WelcomeCard userName={user?.displayName} userRole='faculty' />

             <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                <CardHeader>
                    <CardTitle>Department Overview</CardTitle>
                    <CardDescription>Your department's live attendance and faculty status.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Department Attendance</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">0%</div>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Faculty on Campus</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">0/0</div>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Proxy Alerts</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">0</div>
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
