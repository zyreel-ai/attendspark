
'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart3, Edit, ArrowLeft } from 'lucide-react';
import WelcomeCard from '@/components/WelcomeCard';
import { Skeleton } from '@/components/ui/skeleton';
import BottomNavigation from '@/components/BottomNavigation';
import { StartSessionDialog } from '@/components/faculty/StartSessionDialog';
import DeviceStatusWidget from '@/components/faculty/DeviceStatusWidget';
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
    const [status, setStatus] = useState<'upcoming' | 'live' | 'completed'>('upcoming');
    
    useEffect(() => {
        const updateStatus = () => {
            const now = new Date();
            const today = daysOfWeek[now.getDay()];

            // This card is only for today's classes
            if (classData.dayOfWeek !== today) return;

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
        completed: 'border-red-500',
    };
    
    const attendanceModeMap: Record<NonNullable<Class['mode']>, string> = {
        'qr-only': 'QR Only',
        'qr+ultrasonic': 'Hybrid',
        'ultrasonic-only': 'Ultrasonic'
    };

    const getButtonState = () => {
        switch (status) {
            case 'upcoming':
                return { disabled: true, label: `Starts at ${classData.startTime}`};
            case 'live':
                return { disabled: false, label: 'Start Attendance' };
            case 'completed':
                return { disabled: true, label: 'Class Finished' };
            default:
                return { disabled: true, label: 'Session Closed' };
        }
    };
    const { disabled, label } = getButtonState();

    return (
        <div className={cn("flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg border p-4 bg-background hover:bg-muted/50 transition-colors", statusColors[status])}>
            <div>
                <h3 className="font-semibold">{classData.subject}</h3>
                <p className="text-sm text-muted-foreground">{classData.courseCode} | Room: {classData.room || 'N/A'}</p>
                <p className="text-sm text-muted-foreground mt-1">{classData.startTime} - {classData.endTime}</p>
                {classData.mode && <Badge variant="outline" className="mt-2">{attendanceModeMap[classData.mode] || classData.mode}</Badge>}
            </div>
            <div className="mt-3 sm:mt-0 flex flex-col sm:flex-row justify-end gap-2 shrink-0">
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

  const [isSessionDialogOpen, setIsSessionDialogOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);

  const today = useMemo(() => {
    return daysOfWeek[new Date().getDay()];
  }, []);

  const todaysClassesQuery = useMemo(() => {
      if (!firestore) return null;
      return query(
          collection(firestore, 'classes'),
          where('facultyId', '==', mockUser.uid),
          where('archived', '!=', true),
          where('dayOfWeek', '==', today)
      );
  }, [firestore, today]);
  
  const { data: todaysClasses, isLoading: areClassesLoading } = useCollection<Class>(todaysClassesQuery);

  const handleStartSessionClick = (classData: Class) => {
    setSelectedClass(classData);
    setIsSessionDialogOpen(true);
  };
  
  const sortedTodaysClasses = useMemo(() => {
      return todaysClasses?.sort((a,b) => a.startTime.localeCompare(b.startTime));
  }, [todaysClasses]);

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
                        <CardTitle>Today's Schedule ({today})</CardTitle>
                        <CardDescription>
                          Quickly start attendance for your classes today.
                        </CardDescription>
                    </div>
                    <Link href="/faculty/timetable" passHref>
                        <Button variant="outline" size="sm">
                            <Edit className="mr-2 h-4 w-4" />
                            Manage Full Schedule
                        </Button>
                    </Link>
                </div>
            </CardHeader>
             <CardContent className="space-y-3 p-4 pt-0 md:p-6 md:pt-0">
                {areClassesLoading && <Skeleton className="h-24 w-full" />}
                {!areClassesLoading && sortedTodaysClasses && sortedTodaysClasses.length > 0 ? (
                    sortedTodaysClasses.map(c => (
                        <ClassCard key={c.id} classData={c} onStartSession={handleStartSessionClick} />
                    ))
                ) : (
                    <div className="text-center text-muted-foreground py-6">
                        You have no classes scheduled for today.
                    </div>
                )}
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
