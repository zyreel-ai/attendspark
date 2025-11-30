
'use client';

import { useMemo, useState } from 'react';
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

const ClassCard = ({ classData, onEdit, onArchive }: { classData: Class, onEdit: (c: Class) => void, onArchive: (id: string, name: string) => void }) => {
    const isToday = classData.dayOfWeek === daysOfWeek[new Date().getDay()];
    
    return (
        <div className={cn("flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg border p-4 bg-card hover:bg-muted/50 transition-colors", isToday && "border-primary")}>
            <div>
                <h3 className="font-semibold">{classData.subject}</h3>
                <p className="text-sm text-muted-foreground">{classData.courseCode} | Room: {classData.roomCode || 'N/A'}</p>
                <p className="text-sm text-muted-foreground mt-1">{classData.startTime} - {classData.endTime}</p>
                {classData.mode && <Badge variant="outline" className="mt-2">{attendanceModeMap[classData.mode] || classData.mode}</Badge>}
            </div>
            <div className="mt-4 flex flex-col sm:flex-row justify-end gap-2 shrink-0">
                <Button size="sm" variant="outline" className="w-full sm:w-auto" onClick={() => onEdit(classData)}>
                    <Edit className="mr-2 h-4 w-4" /> Edit
                </Button>
                <Button size="sm" variant="destructive" className="w-full sm:w-auto" onClick={() => onArchive(classData.id, classData.subject)}>
                    <Archive className="mr-2 h-4 w-4" /> Archive
                </Button>
            </div>
        </div>
    );
};


export default function FacultyTimetablePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user } = useUser();

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingClass, setEditingClass] = useState<Class | null>(null);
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

    const handleAddNewClass = () => {
        setEditingClass(null);
        setIsDialogOpen(true);
    };

    const handleEditClass = (classData: Class) => {
        setEditingClass(classData);
        setIsDialogOpen(true);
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
        setIsDialogOpen(false);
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

    const isLoading = isClassesLoading || areCoursesLoading || areRoomsLoading;

    if (!user) return null;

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
                        <CardDescription>Add, edit, or remove your class schedules. Classes for today are highlighted.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue={today} className="w-full">
                            <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
                                {daysOfWeek.slice(1,7).map(day => <TabsTrigger key={day} value={day}>{day.substring(0,3)}</TabsTrigger>)}
                            </TabsList>
                            {daysOfWeek.slice(1,7).map(day => (
                                <TabsContent key={day} value={day} className="mt-4">
                                    <div className="space-y-3">
                                    {isLoading ? (
                                        <>
                                            <Skeleton className="h-28 w-full" />
                                            <Skeleton className="h-28 w-full" />
                                        </>
                                    ) : classesByDay[day] && classesByDay[day].length > 0 ? (
                                        classesByDay[day].map(c => (
                                            <ClassCard key={c.id} classData={c} onEdit={handleEditClass} onArchive={handleArchiveClass} />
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
                isOpen={isDialogOpen}
                onOpenChange={(isOpen) => {
                    if (!isOpen) setEditingClass(null);
                    setIsDialogOpen(isOpen);
                }}
                classData={editingClass}
                faculty={[{ id: user.uid, name: user.displayName || 'Me', role: 'faculty'}]}
                courses={courses || []}
                rooms={rooms || []}
                onSave={handleSaveClass}
                isLoading={isLoading}
            />
        </div>
    );
}
