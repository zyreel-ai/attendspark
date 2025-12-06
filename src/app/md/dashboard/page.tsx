'use client';
import { useRouter } from 'next/navigation';
import WelcomeCard from '@/components/WelcomeCard';
import { useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Shield, TrendingUp, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function MDDashboard() {
  const router = useRouter();
  const { user } = useUser();

  const handleMessageHODs = () => {
      router.push('/chat');
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fadeIn">
        <h1 className="text-2xl font-bold mb-4">Executive Summary</h1>
        <div className="flex flex-col gap-6">
            <WelcomeCard userName={user?.displayName} userRole='admin' />

             <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                <CardHeader>
                    <CardTitle>Institution Health</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-center p-10">
                    <div className="relative h-48 w-48">
                        <svg className="w-full h-full" viewBox="0 0 36 36">
                            <path className="text-muted/20" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="2"></path>
                            <path className="text-green-500" strokeDasharray="92, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"></path>
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-5xl font-bold text-green-500">92</span>
                            <span className="text-sm text-muted-foreground">/ 100</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader><CardTitle className="text-sm font-medium">Today's Attendance</CardTitle></CardHeader>
                    <CardContent><p className="text-2xl font-bold">95.2%</p></CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="text-sm font-medium">Faculty Punctuality</CardTitle></CardHeader>
                    <CardContent><p className="text-2xl font-bold">98%</p></CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="text-sm font-medium">Proxy Attempts Blocked</CardTitle></CardHeader>
                    <CardContent><p className="text-2xl font-bold">128</p></CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="text-sm font-medium">At Risk Students</CardTitle></CardHeader>
                    <CardContent><p className="text-2xl font-bold">42</p></CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
                <CardContent className="flex gap-4">
                     <Button variant="outline" onClick={() => router.push('/chat')}>
                        <MessageSquare className="mr-2 h-4 w-4"/> Message Principal
                     </Button>
                     <Button variant="outline" onClick={handleMessageHODs}>
                        <MessageSquare className="mr-2 h-4 w-4"/> Message All HODs
                     </Button>
                </CardContent>
            </Card>
        </div>
      </main>
    </div>
  );
}
