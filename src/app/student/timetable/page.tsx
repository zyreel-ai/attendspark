
'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, useDoc, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import LoadingSpinner from '@/components/LoadingSpinner';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    facultyName: string;
    dayOfWeek: string;
    startTime: string;
    endTime:string;
    archived?: boolean;
    roomId: string;
    roomCode: string;
    mode?: "qr-only" | "qr+ultrasonic" | "ultrasonic-only";
    department?: string;
    year?: string;
    section?: string;
}

interface StudentProfile {
    department?: string;
    year?: string;
    section?: string;
}

interface ActiveSession {
    id: string;
    scheduleId: string;
}

const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const attendanceModeMap: Record<NonNullable<Class['mode']>, string> = {
    'qr-only': 'QR',
    'qr+ultrasonic': 'QR + Ultrasonic',
    'ultrasonic-only': 'Ultrasonic'
};


const ClassCard = ({ classData, activeSessionMap }: { classData: Class, activeSessionMap: Map<string, string> }) => {
    const router = useRouter();
    const [status, setStatus] = useState<'upcoming' | 'live' | 'completed'>('upcoming');
    
    const isSessionActive = useMemo(() => activeSessionMap.has(classData.id), [activeSessionMap, classData.id]);
    
    useEffect(() => {
        const updateStatus = () => {
            const now = new Date();
            const today = daysOfWeek[now.getDay()];

            if (classData.dayOfWeek !== today) {
                const classDayIndex = daysOfWeek.indexOf(classData.dayOfWeek);
                const todayIndex = now.getDay();
                if(classDayIndex < todayIndex && !(classDayIndex === 0 && todayIndex === 6) ) { // Handle week wrap around
                    setStatus('completed');
                } else {
                    setStatus('upcoming');
                }
                return;
            };

            const [startHour, startMinute] = classData.startTime.split(':').map(Number);
            const [endHour, endMinute] = classData.endTime.split(':').map(Number);
            
            const startTime = new Date(now);
            startTime.setHours(startHour, startMinute, 0, 0);

            const endTime = new Date(now);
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
        const interval = setInterval(updateStatus, 60000); // Update every minute
        return () => clearInterval(interval);
    }, [classData]);

    const statusColors = {
        upcoming: 'border-blue-500',
        live: 'border-green-500',
        completed: 'border-gray-400',
    };

    const getButtonState = () => {
         if (classData.dayOfWeek !== daysOfWeek[new Date().getDay()]) {
            return { disabled: true, label: `On ${classData.dayOfWeek}`};
        }
        // If a session is active from the DB, it's live
        if (isSessionActive) {
             return { disabled: false, label: 'Mark Attendance' };
        }
        
        switch (status) {
            case 'upcoming':
                return { disabled: true, label: `Starts at ${classData.startTime}`};
            case 'live': // This is a fallback if the live session doc hasn't been read yet
                return { disabled: false, label: 'Mark Attendance' };
            case 'completed':
                return { disabled: true, label: 'Class Over' };
            default:
                return { disabled: true, label: 'Session Closed' };
        }
    };
    const { disabled, label } = getButtonState();

    return (
        <div className={cn("flex flex-col justify-between rounded-lg border p-4 bg-card hover:bg-muted/50 transition-colors border-l-4", statusColors[status])}>
            <div>
                <div className="flex justify-between items-start">
                    <h3 className="font-semibold">{classData.subject}</h3>
                    {classData.mode && <Badge variant="outline">{attendanceModeMap[classData.mode] || classData.mode}</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">{classData.courseCode} | {classData.facultyName}</p>
                <p className="text-sm text-muted-foreground mt-1">{classData.startTime} - {classData.endTime} | Room: {classData.roomCode || 'N/A'}</p>
            </div>
             <div className="mt-4 flex flex-col sm:flex-row justify-end gap-2">
                 <Button 
                    size="sm" 
                    className="w-full sm:w-auto" 
                    onClick={() => router.push('/student/attendance')}
                    disabled={disabled}
                 >
                    {label}
                 </Button>
            </div>
        </div>
    );
};


function PageLoadingSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-pulse">
                 <Skeleton className="h-9 w-40 mb-4" />
                 <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-48" />
                    </CardHeader>
                    <CardContent className="space-y-4 pt-4">
                        <div className="flex items-center justify-center p-1 rounded-md bg-muted h-10">
                           <Skeleton className="h-8 w-full" />
                        </div>
                        <Skeleton className="h-32 w-full" />
                        <Skeleton className="h-32 w-full" />
                    </CardContent>
                 </Card>
            </main>
            <BottomNavigation />
        </div>
    )
}

export default function StudentTimetablePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const today = useMemo(() => daysOfWeek[new Date().getDay()], []);

    const studentDocRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'users', user.uid);
    }, [firestore, user]);

    const { data: studentProfile, isLoading: isProfileLoading } = useDoc<StudentProfile>(studentDocRef);

     const classesQuery = useMemoFirebase(() => {
        if (!firestore || !studentProfile || !studentProfile.department || !studentProfile.year || !studentProfile.section) {
            return null;
        }
        
        return query(
            collection(firestore, 'timetable'), 
            where('archived', '!=', true),
            where('department', '==', studentProfile.department),
            where('year', '==', studentProfile.year),
            where('section', '==', studentProfile.section)
        );
    }, [firestore, studentProfile]);
    
    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    const activeSessionsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'attendance_sessions'), where('status', '==', 'active'));
    }, [firestore]);
    const { data: activeSessions, isLoading: areSessionsLoading } = useCollection<ActiveSession>(activeSessionsQuery);

    const activeSessionMap = useMemo(() => {
        if (!activeSessions) return new Map();
        return new Map(activeSessions.map(s => [s.scheduleId, s.id]));
    }, [activeSessions]);


    const classesByDay = useMemo(() => {
      const grouped: Record<string, Class[]> = {};
      daysOfWeek.slice(1, 7).forEach(day => { grouped[day] = [] }); // Mon-Sat

      classes?.forEach(c => {
          if (grouped[c.dayOfWeek]) {
              grouped[c.dayOfWeek].push(c);
          }
      });
      
      for(const day in grouped) {
          grouped[day].sort((a,b) => a.startTime.localeCompare(b.startTime));
      }
      return grouped;
    }, [classes]);

    const isLoading = isUserLoading || isProfileLoading || (!!studentProfile?.department && (isClassesLoading || areSessionsLoading));
    const isProfileIncomplete = !isProfileLoading && !!studentProfile && !studentProfile.department;

    if (isLoading && !isProfileIncomplete) {
        return <PageLoadingSkeleton />;
    }
    
    if (isProfileIncomplete) {
        return (
             <div className="flex min-h-screen w-full flex-col">
                 <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn flex items-center justify-center">
                    <Card className="max-w-md text-center">
                        <CardHeader><CardTitle>Profile Incomplete</CardTitle></CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">Your academic details are missing. Please contact administration to have your profile updated.</p>
                            <Button className="mt-4" onClick={() => router.push('/student/profile')}>Go to Profile</Button>
                        </CardContent>
                    </Card>
                 </main>
                <BottomNavigation />
            </div>
        )
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.push('/student/dashboard')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                <Card className="animate-slideUpAndFade">
                    <CardHeader>
                        <CardTitle>My Weekly Timetable</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue={today} className="w-full">
                            <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
                                {daysOfWeek.slice(1,7).map(day => <TabsTrigger key={day} value={day}>{day.substring(0,3)}</TabsTrigger>)}
                            </TabsList>
                            {daysOfWeek.slice(1,7).map(day => (
                                <TabsContent key={day} value={day} className="mt-4 space-y-3">
                                    {isClassesLoading ? (
                                        <Skeleton className="h-32 w-full animate-pulse" />
                                    ) : classesByDay[day] && classesByDay[day].length > 0 ? (
                                        classesByDay[day].map(c => (
                                            <ClassCard key={c.id} classData={c} activeSessionMap={activeSessionMap} />
                                        ))
                                    ) : (
                                        <div className="text-center text-muted-foreground py-16">
                                            You have no classes scheduled for {day}.
                                        </div>
                                    )}
                                </TabsContent>
                            ))}
                        </Tabs>
                    </CardContent>
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}

    