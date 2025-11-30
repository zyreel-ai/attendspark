
'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart3, Edit } from 'lucide-react';
import WelcomeCard from '@/components/WelcomeCard';
import { Skeleton } from '@/components/ui/skeleton';
import BottomNavigation from '@/components/BottomNavigation';
import { StartSessionDialog } from '@/components/faculty/StartSessionDialog';
import DeviceStatusWidget from '@/components/faculty/DeviceStatusWidget';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    archived?: boolean;
    mode?: "qr-only" | "qr+ultrasonic" | "ultrasonic-only";
    roomId: string;
    year?: string;
    section?: string;
}

interface ActiveSession {
    id: string;
    scheduleId: string;
}

const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const ClassCard = ({ classData, onStartSession, isSessionActive, onContinueSession }: { classData: Class, onStartSession: (c: Class) => void, isSessionActive: boolean, onContinueSession: (c: Class) => void }) => {
    const [status, setStatus] = useState<'upcoming' | 'live' | 'completed'>('upcoming');
    
    useEffect(() => {
        const updateStatus = () => {
            const now = new Date();
            const today = daysOfWeek[now.getDay()];

            if (classData.dayOfWeek !== today) {
                setStatus('upcoming'); // Default for non-today classes
                return;
            }

            const [startHour, startMinute] = classData.startTime.split(':').map(Number);
            const [endHour, endMinute] = classData.endTime.split(':').map(Number);
            
            const startTime = new Date();
            startTime.setHours(startHour, startMinute, 0, 0);

            const endTime = new Date();
            endTime.setHours(endHour, endMinute, 0, 0);

            if (now < startTime) {
                setStatus('upcoming');
            } else if (now >= startTime && now <= endTime) {
                setStatus('live');
            } else {
                setStatus('completed');
            }
        };

        updateStatus();
        const interval = setInterval(updateStatus, 30000); 
        return () => clearInterval(interval);
    }, [classData]);

    const statusConfig = {
        upcoming: { color: 'border-blue-500', label: `Starts at ${classData.startTime}`, disabled: true },
        live: { color: 'border-green-500', label: 'Start Attendance', disabled: false },
        completed: { color: 'border-red-500', label: 'Class Finished', disabled: true },
    };
    
    let { color, label, disabled } = statusConfig[status];

    const attendanceModeMap: Record<NonNullable<Class['mode']>, string> = {
        'qr-only': 'QR Only',
        'qr+ultrasonic': 'Hybrid',
        'ultrasonic-only': 'Ultrasonic'
    };

    if (isSessionActive) {
        return (
             <div className={cn("flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg border-l-4 p-4 bg-green-50 border-green-500 transition-all")}>
                <div>
                    <h3 className="font-semibold">{classData.subject}</h3>
                    <p className="text-sm text-muted-foreground">{classData.courseCode}</p>
                    <Badge variant="secondary" className="mt-2 animate-pulse">Session In Progress</Badge>
                </div>
                <div className="mt-3 sm:mt-0 flex justify-end gap-2 shrink-0">
                     <Button 
                        size="sm" 
                        className="w-full sm:w-auto" 
                        onClick={() => onContinueSession(classData)}
                     >
                        View Live Session
                     </Button>
                </div>
            </div>
        )
    }

    return (
        <div className={cn("flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg border-l-4 p-4 bg-card hover:bg-muted/50 transition-all", color)}>
            <div>
                <h3 className="font-semibold">{classData.subject}</h3>
                <p className="text-sm text-muted-foreground">{classData.courseCode} | Room: {classData.roomId || 'N/A'}</p>
                <p className="text-sm text-muted-foreground mt-1">{classData.startTime} - {classData.endTime}</p>
                {classData.mode && <Badge variant="outline" className="mt-2">{attendanceModeMap[classData.mode] || classData.mode}</Badge>}
            </div>
            <div className="mt-3 sm:mt-0 flex justify-end gap-2 shrink-0">
                 <Button 
                    size="sm" 
                    className="w-full sm:w-auto" 
                    onClick={() => onStartSession(classData)}
                    disabled={disabled}
                 >
                    {label}
                 </Button>
            </div>
        </div>
    );
};


export default function FacultyDashboard() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user } = useUser();

  const [isSessionDialogOpen, setIsSessionDialogOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);

  const today = useMemo(() => {
    return daysOfWeek[new Date().getDay()];
  }, []);

  const todaysClassesQuery = useMemoFirebase(() => {
      if (!firestore || !user?.uid) return null;
      return query(
          collection(firestore, 'timetable'),
          where('facultyId', '==', user.uid),
          where('archived', '!=', true),
          where('dayOfWeek', '==', today)
      );
  }, [firestore, today, user?.uid]);
  
  const { data: todaysClasses, isLoading: areClassesLoading } = useCollection<Class>(todaysClassesQuery);

  const activeSessionsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
        collection(firestore, 'sessions'),
        where('facultyId', '==', user.uid),
        where('status', '==', 'active')
    );
  }, [firestore, user?.uid]);

  const { data: activeSessions } = useCollection<ActiveSession>(activeSessionsQuery);

  const activeSessionMap = useMemo(() => {
    if (!activeSessions) return new Map();
    return new Map(activeSessions.map(s => [s.scheduleId, s.id]));
  }, [activeSessions]);

  const handleStartSessionClick = (classData: Class) => {
    setSelectedClass(classData);
    setIsSessionDialogOpen(true);
  };

  const handleContinueSession = (classData: Class) => {
    const sessionId = activeSessionMap.get(classData.id);
    if(sessionId) {
      router.push(`/faculty/attendance/session?sessionId=${sessionId}`);
    } else {
        toast.error("Could not find the active session. It might have ended.");
    }
  }
  
  const sortedTodaysClasses = useMemo(() => {
      return todaysClasses?.sort((a,b) => a.startTime.localeCompare(b.startTime));
  }, [todaysClasses]);

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-6 animate-fadeIn">
        <div className="flex flex-col gap-6">
          <WelcomeCard userName={user?.displayName} userRole='faculty' />

           <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
            <CardHeader className="p-4 md:p-6">
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>Today's Schedule ({today})</CardTitle>
                        <CardDescription>
                          Quickly start attendance for your classes today.
                        </CardDescription>
                    </div>
                    <Link href="/faculty/timetable" passHref>
                        <Button variant="outline" size="sm">
                            <Edit className="mr-2 h-4 w-4" />
                            Manage Schedule
                        </Button>
                    </Link>
                </div>
            </CardHeader>
             <CardContent className="space-y-3 p-4 pt-0 md:p-6 md:pt-0">
                {areClassesLoading && <Skeleton className="h-24 w-full" />}
                {!areClassesLoading && sortedTodaysClasses && sortedTodaysClasses.length > 0 ? (
                    sortedTodaysClasses.map(c => (
                        <ClassCard 
                            key={c.id} 
                            classData={c} 
                            onStartSession={handleStartSessionClick}
                            isSessionActive={activeSessionMap.has(c.id)}
                            onContinueSession={handleContinueSession}
                        />
                    ))
                ) : (
                    <div className="text-center text-muted-foreground py-10">
                        You have no classes scheduled for today.
                    </div>
                )}
            </CardContent>
          </Card>
          
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/faculty/analytics" className="block">
                <Card className="animate-slideUpAndFade h-full hover:bg-muted/50 transition-colors" style={{animationDelay: '200ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                    <CardTitle>Attendance Overview</CardTitle>
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <CardDescription>
                    View and analyze attendance data for all your classes.
                    </CardDescription>
                </CardContent>
                </Card>
            </Link>
             <DeviceStatusWidget />
          </div>
        </div>
      </main>
      <BottomNavigation />
      {selectedClass && (
        <StartSessionDialog
          isOpen={isSessionDialogOpen}
          onOpenChange={setIsSessionDialogOpen}
          classData={selectedClass}
        />
      )}
    </div>
  );
}

    