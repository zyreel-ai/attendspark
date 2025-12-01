
'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, updateDocumentNonBlocking, addDocumentNonBlocking, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Archive, Edit } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { ClassFormDialog } from '@/components/admin/ClassFormDialog';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import type { Course } from '@/app/admin/courses/page';
import type { Room } from '@/app/admin/rooms/page';
import { cn } from '@/lib/utils';
import { StartSessionDialog } from '@/components/faculty/StartSessionDialog';

export interface Class {
    id: string;
    subject: string;
    courseId: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
    roomId: string;
    roomCode: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    archived?: boolean;
    mode?: "qr-only" | "qr+ultrasonic" | "ultrasonic-only";
    year?: string;
    section?: string;
    department?: string;
}

export const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const attendanceModeMap: Record<NonNullable<Class['mode']>, string> = {
    'qr-only': 'QR Only',
    'qr+ultrasonic': 'Hybrid',
    'ultrasonic-only': 'Ultrasonic'
};

const ClassCard = ({ classData, onEdit, onArchive, onStartSession }: { classData: Class, onEdit: (c: Class) => void, onArchive: (id: string, name: string) => void, onStartSession: (c: Class) => void }) => {
    const router = useRouter();
    const [status, setStatus] = useState<'upcoming' | 'live' | 'completed'>('upcoming');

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
            }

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
        const interval = setInterval(updateStatus, 60000);
        return () => clearInterval(interval);
    }, [classData]);

    const statusConfig = {
        upcoming: { color: 'border-blue-500', label: `Starts at ${classData.startTime}`, disabled: true },
        live: { color: 'border-green-500', label: 'Start Attendance', disabled: false },
        completed: { color: 'border-gray-400', label: 'Class Over', disabled: true },
    };
    
    let { color, label, disabled } = statusConfig[status];

    if (classData.dayOfWeek !== daysOfWeek[new Date().getDay()]) {
        label = `On ${classData.dayOfWeek}`;
        disabled = true;
    }

    return (
        <div className={cn("flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg border p-4 bg-card hover:bg-muted/50 transition-colors border-l-4", color)}>
             <div>
                <div className="flex justify-between items-start">
                    <h3 className="font-semibold">{classData.subject}</h3>
                    {classData.mode && <Badge variant="outline">{attendanceModeMap[classData.mode] || classData.mode}</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">{classData.courseCode} | Room: {classData.roomCode || 'N/A'}</p>
                <p className="text-sm text-muted-foreground mt-1">{classData.startTime} - {classData.endTime}</p>
            </div>
            <div className="mt-4 flex flex-col sm:flex-row justify-end items-center gap-2 shrink-0">
                 <Button size="sm" className="w-full sm:w-auto" onClick={() => onStartSession(classData)} disabled={disabled}>
                    {label}
                </Button>
                <div className="flex w-full sm:w-auto">
                    <Button size="sm" variant="ghost" className="w-1/2 sm:w-auto" onClick={() => onEdit(classData)}>
                        <Edit className="mr-2 h-4 w-4" /> Edit
                    </Button>
                    <Button size="sm" variant="ghost" className="w-1/2 sm:w-auto text-destructive hover:text-destructive" onClick={() => onArchive(classData.id, classData.subject)}>
                        <Archive className="mr-2 h-4 w-4" /> Archive
                    </Button>
                </div>
            </div>
        </div>
    );
};

function TimetableSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-pulse">
                <div className="flex items-center justify-between mb-4">
                    <Skeleton className="h-9 w-40" />
                    <Skeleton className="h-9 w-32" />
                </div>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-48" />
                        <Skeleton className="h-5 w-72 mt-2" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-center p-1 rounded-md bg-muted h-10">
                            <div className="grid w-full grid-cols-3 md:grid-cols-6 gap-1">
                                {Array.from({length: 6}).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
                            </div>
                        </div>
                        <div className="mt-4 space-y-3">
                            <Skeleton className="h-28 w-full" />
                            <Skeleton className="h-28 w-full" />
                            <Skeleton className="h-28 w-full" />
                        </div>
                    </CardContent>
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}

export default function FacultyTimetablePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

    const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
    const [isSessionDialogOpen, setIsSessionDialogOpen] = useState(false);
    const [editingClass, setEditingClass] = useState<Class | null>(null);
    const [selectedClass, setSelectedClass] = useState<Class | null>(null);

    const today = useMemo(() => daysOfWeek[new Date().getDay()], []);

    const classesQuery = useMemoFirebase(() => {
        if (!firestore || !user?.uid) return null;
        return query(
            collection(firestore, 'timetable'), 
            where('facultyId', '==', user.uid),
            where('archived', '!=', true)
        );
    }, [firestore, user?.uid]);

    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);
    
    const coursesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'courses')) : null, [firestore]);
    const { data: courses, isLoading: areCoursesLoading } = useCollection<Course>(coursesQuery);

    const roomsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'rooms')) : null, [firestore]);
    const { data: rooms, isLoading: areRoomsLoading } = useCollection<Room>(roomsQuery);
    
    const handleStartSessionClick = (classData: Class) => {
        setSelectedClass(classData);
        setIsSessionDialogOpen(true);
    };

    const handleAddNewClass = () => {
        setEditingClass(null);
        setIsFormDialogOpen(true);
    };

    const handleEditClass = (classData: Class) => {
        setEditingClass(classData);
        setIsFormDialogOpen(true);
    };

    const handleArchiveClass = (classId: string, className: string) => {
        if (!firestore) return;
        if(window.confirm(`Are you sure you want to archive "${className}"? This hides it from your schedule but preserves all past attendance data.`)) {
            updateDocumentNonBlocking(doc(firestore, 'timetable', classId), { archived: true });
            toast.success(`Class "${className}" has been archived.`);
        }
    };

    const handleSaveClass = (classData: Omit<Class, 'id' | 'archived'>) => {
        if (!firestore || !user) return;

        const finalClassData = {
            ...classData,
            facultyId: user.uid,
            facultyName: user.displayName || 'Faculty',
        };

        if (editingClass) {
            const classDocRef = doc(firestore, 'timetable', editingClass.id);
            updateDocumentNonBlocking(classDocRef, finalClassData);
            toast.success(`Class "${classData.subject}" has been updated.`);
        } else {
            addDocumentNonBlocking(collection(firestore, 'timetable'), { ...finalClassData, archived: false });
            toast.success(`Class "${classData.subject}" has been added.`);
        }
        setIsFormDialogOpen(false);
        setEditingClass(null);
    };
    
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

    const isLoading = isUserLoading || isClassesLoading || areCoursesLoading || areRoomsLoading;

    if (isLoading) {
        return <TimetableSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <div className="flex items-center justify-between mb-4">
                    <Button variant="outline" size="sm" onClick={() => router.push('/faculty/dashboard')}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Dashboard
                    </Button>
                    <Button size="sm" onClick={handleAddNewClass}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New Class
                    </Button>
                </div>

                <Card className="animate-slideUpAndFade">
                    <CardHeader>
                        <CardTitle>My Weekly Timetable</CardTitle>
                        <CardDescription>Add, edit, or remove your class schedules. Live classes are highlighted in green.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue={today} className="w-full">
                            <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
                                {daysOfWeek.slice(1,7).map(day => <TabsTrigger key={day} value={day}>{day.substring(0,3)}</TabsTrigger>)}
                            </TabsList>
                            {daysOfWeek.slice(1,7).map(day => (
                                <TabsContent key={day} value={day} className="mt-4">
                                    <div className="space-y-3">
                                    {isClassesLoading ? (
                                        <>
                                            <Skeleton className="h-28 w-full" />
                                            <Skeleton className="h-28 w-full" />
                                        </>
                                    ) : classesByDay[day] && classesByDay[day].length > 0 ? (
                                        classesByDay[day].map(c => (
                                            <ClassCard 
                                                key={c.id} 
                                                classData={c} 
                                                onEdit={handleEditClass} 
                                                onArchive={handleArchiveClass}
                                                onStartSession={handleStartSessionClick}
                                            />
                                        ))
                                    ) : (
                                        <div className="text-center text-muted-foreground py-16">
                                            You have no classes scheduled for {day}.
                                        </div>
                                    )}
                                    </div>
                                </TabsContent>
                            ))}
                        </Tabs>
                    </CardContent>
                </Card>
            </main>
            <BottomNavigation />
             <ClassFormDialog
                isOpen={isFormDialogOpen}
                onOpenChange={(isOpen) => {
                    if (!isOpen) setEditingClass(null);
                    setIsFormDialogOpen(isOpen);
                }}
                classData={editingClass}
                faculty={user ? [{ id: user.uid, name: user.displayName || 'Me', role: 'faculty'}] : []}
                courses={courses || []}
                rooms={rooms || []}
                onSave={handleSaveClass}
                isLoading={areCoursesLoading || areRoomsLoading}
            />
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
