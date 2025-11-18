
'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { QrCode, CalendarDays, BarChart3, Edit, GraduationCap, BookOpen, ArrowLeft, Bell } from 'lucide-react';
import WelcomeCard from '@/components/WelcomeCard';
import { Skeleton } from '@/components/ui/skeleton';
import BottomNavigation from '@/components/BottomNavigation';
import { StartSessionDialog } from '@/components/faculty/StartSessionDialog';
import DeviceStatusWidget from '@/components/faculty/DeviceStatusWidget';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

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
    room?: string;
    year?: string;
    section?: string;
}

const mockUser = {
  uid: 'mock_faculty_id', // A stable mock ID
  displayName: 'Faculty Member',
  role: 'faculty' as const,
};

const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const ClassCard = ({ classData, onStartSession }: { classData: Class, onStartSession: (c: Class) => void }) => {
    const [status, setStatus] = useState<'future' | 'live' | 'past' | 'not-today'>('not-today');
    const [buttonState, setButtonState] = useState<'not-started' | 'start-now' | 'live' | 'closed'>('closed');
    const now = new Date();

    useEffect(() => {
        const updateStatus = () => {
            const today = daysOfWeek[now.getDay()];
            if (classData.dayOfWeek !== today) {
                setStatus('not-today');
                setButtonState('closed');
                return;
            }

            const [startHour, startMinute] = classData.startTime.split(':').map(Number);
            const [endHour, endMinute] = classData.endTime.split(':').map(Number);
            
            const startTime = new Date(now);
            startTime.setHours(startHour, startMinute, 0, 0);

            const endTime = new Date(now);
            endTime.setHours(endHour, endMinute, 0, 0);

            if (now < startTime) {
                setStatus('future');
                const diffMinutes = (startTime.getTime() - now.getTime()) / (1000 * 60);
                if (diffMinutes <= 15) {
                    setButtonState('start-now');
                } else {
                    setButtonState('not-started');
                }
            } else if (now >= startTime && now <= endTime) {
                setStatus('live');
                setButtonState('live');
            } else {
                setStatus('past');
                setButtonState('closed');
            }
        };

        updateStatus();
        const interval = setInterval(updateStatus, 60000); // Update every minute
        return () => clearInterval(interval);
    }, [classData, now]);

    const statusColors = {
        future: 'border-blue-500',
        live: 'border-green-500',
        past: 'border-red-500',
        'not-today': 'border-transparent',
    };
    
    const attendanceModeMap = {
        'qr-only': 'QR',
        'qr+ultrasonic': 'QR + Ultrasonic',
        'ultrasonic-only': 'Ultrasonic'
    };

    return (
        <div className={cn("flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg border p-4 bg-background hover:bg-muted/50 transition-colors", statusColors[status])}>
            <div>
                <h3 className="font-semibold">{classData.subject}</h3>
                <p className="text-sm text-muted-foreground">{classData.courseCode} | Room: {classData.room || 'N/A'}</p>
                <p className="text-sm text-muted-foreground mt-1">{classData.startTime} - {classData.endTime}</p>
                {classData.mode && <Badge variant="outline" className="mt-2">{attendanceModeMap[classData.mode] || classData.mode}</Badge>}
            </div>
            <div className="mt-3 sm:mt-0 flex flex-col sm:flex-row justify-end gap-2 shrink-0">
                 {status !== 'not-today' && (
                     <Button 
                        size="sm" 
                        className="w-full sm:w-auto" 
                        onClick={() => onStartSession(classData)}
                        disabled={buttonState === 'not-started' || buttonState === 'closed' || buttonState === 'live'}
                     >
                        {buttonState === 'not-started' && 'Not Started Yet'}
                        {buttonState === 'start-now' && 'Start Now'}
                        {buttonState === 'live' && 'Session Live'}
                        {buttonState === 'closed' && 'Session Closed'}
                     </Button>
                )}
            </div>
        </div>
    );
};


export default function FacultyDashboard() {
  const router = useRouter();
  const firestore = useFirestore();

  const [isSessionDialogOpen, setIsSessionDialogOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);

  const today = useMemo(() => {
    return daysOfWeek[new Date().getDay()];
  }, []);

  const allMyClassesQuery = useMemo(() => {
      if (!firestore) return null;
      return query(
          collection(firestore, 'classes'),
          where('facultyId', '==', mockUser.uid),
          where('archived', '!=', true)
      );
  }, [firestore]);
  
  const usersQuery = useMemo(() => firestore ? query(collection(firestore, 'users'), where('role', '==', 'student')) : null, [firestore]);

  const { data: allMyClasses, isLoading: areAllClassesLoading } = useCollection<Class>(allMyClassesQuery);
  const { data: allStudents, isLoading: areStudentsLoading } = useCollection(usersQuery);

  const handleStartSessionClick = (classData: Class) => {
    setSelectedClass(classData);
    setIsSessionDialogOpen(true);
  };
  
  const classesByDay = useMemo(() => {
      const grouped: Record<string, Class[]> = {};
      daysOfWeek.slice(1, 7).forEach(day => { grouped[day] = [] }); // Mon-Sat

      allMyClasses?.forEach(c => {
          if (grouped[c.dayOfWeek]) {
              grouped[c.dayOfWeek].push(c);
          }
      });
      
      for(const day in grouped) {
          grouped[day].sort((a,b) => a.startTime.localeCompare(b.startTime));
      }
      return grouped;
  }, [allMyClasses]);

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-6 animate-fadeIn">
        <Button variant="outline" size="sm" onClick={() => router.push('/')} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Role Selection
        </Button>
        <div className="flex flex-col gap-4">
          <WelcomeCard userName={mockUser.displayName} userRole={mockUser.role} />

           <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
            <CardHeader className="p-4 md:p-6">
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>My Weekly Schedule</CardTitle>
                        <CardDescription>
                          Quickly start attendance for your classes.
                        </CardDescription>
                    </div>
                    <Link href="/faculty/timetable" passHref>
                        <Button variant="outline" size="sm">
                             <Edit className="mr-2 h-4 w-4" />
                            Manage Classes
                        </Button>
                    </Link>
                </div>
            </CardHeader>
             <CardContent className="space-y-3 p-4 pt-0 md:p-6 md:pt-0">
                 <Tabs defaultValue={today} className="w-full">
                    <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
                        {daysOfWeek.slice(1,7).map(day => <TabsTrigger key={day} value={day}>{day.substring(0,3)}</TabsTrigger>)}
                    </TabsList>
                    {daysOfWeek.slice(1,7).map(day => (
                        <TabsContent key={day} value={day} className="mt-4 space-y-3">
                             {areAllClassesLoading && <Skeleton className="h-24 w-full" />}
                             {!areAllClassesLoading && classesByDay[day] && classesByDay[day].length > 0 ? (
                                classesByDay[day].map(c => (
                                    <ClassCard key={c.id} classData={c} onStartSession={handleStartSessionClick} />
                                ))
                             ) : (
                                <div className="text-center text-muted-foreground py-6">
                                    You have no classes scheduled for {day}.
                                </div>
                             )}
                        </TabsContent>
                    ))}
                </Tabs>
            </CardContent>
          </Card>
          
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/faculty/analytics" className="block hover:bg-muted/50 rounded-lg transition-colors">
                <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '200ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                    <CardTitle className="text-sm font-medium">Attendance Overview</CardTitle>
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <CardDescription>
                    View and analyze attendance data for your classes.
                    </CardDescription>
                </CardContent>
                </Card>
            </Link>
             <Card className="animate-slideUpAndFade h-full" style={{animationDelay: '300ms'}}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                    <CardTitle className="text-sm font-medium">Device Status</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <DeviceStatusWidget />
                </CardContent>
            </Card>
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

    