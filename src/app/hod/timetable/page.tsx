'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, updateDocumentNonBlocking, addDocumentNonBlocking, useUser, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, where, doc, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { PlusCircle, Archive, Edit, AlertTriangle } from 'lucide-react';
import { ClassFormDialog } from '@/components/admin/ClassFormDialog';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import type { Course } from '@/app/admin/courses/page';
import type { Room } from '@/app/admin/rooms/page';
import { cn } from '@/lib/utils';
import { Alert, AlertTitle } from '@/components/ui/alert';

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
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}

export default function HODTimetablePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

    const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
    const [editingClass, setEditingClass] = useState<Class | null>(null);
    const today = useMemo(() => daysOfWeek[new Date().getDay()], []);

    const hodProfileQuery = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
    const { data: hodProfile, isLoading: isProfileLoading } = useDoc<{department: string}>(hodProfileQuery);

    const department = hodProfile?.department;

    const classesQuery = useMemoFirebase(() => {
        if (!department) return null;
        return query(
            collection(firestore, 'timetable'), 
            where('department', '==', department),
            where('archived', '!=', true)
        );
    }, [department]);
    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    const clashesQuery = useMemoFirebase(() => {
        if (!department) return null;
        return query(collection(firestore, 'clashes'), where('department', '==', department), where('resolved', '==', false), orderBy('detectedAt', 'desc'));
    }, [department]);
    const {data: clashes, isLoading: areClashesLoading} = useCollection(clashesQuery);
    
    const facultyQuery = useMemoFirebase(() => {
      if(!department) return null;
      return query(collection(firestore, 'public_profiles'), where('department', '==', department), where('role', '==', 'faculty'));
    }, [department]);
    const { data: faculty, isLoading: isFacultyLoading } = useCollection<{ id: string; name: string; }>(facultyQuery);

    const coursesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'courses')) : null, [firestore]);
    const { data: courses, isLoading: areCoursesLoading } = useCollection<Course>(coursesQuery);

    const roomsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'rooms')) : null, [firestore]);
    const { data: rooms, isLoading: areRoomsLoading } = useCollection<Room>(roomsQuery);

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
        if(window.confirm(`Are you sure you want to archive "${className}"? This hides it from schedules but preserves past attendance data.`)) {
            updateDocumentNonBlocking(doc(firestore, 'timetable', classId), { archived: true });
            toast.success(`Class "${className}" has been archived.`);
        }
    };

    const handleSaveClass = (classData: Omit<Class, 'id' | 'archived'>) => {
        if (!firestore || !user || !department) return;
        const finalData = { ...classData, department };
        if (editingClass) {
            updateDocumentNonBlocking(doc(firestore, 'timetable', editingClass.id), finalData);
        } else {
            addDocumentNonBlocking(collection(firestore, 'timetable'), { ...finalData, archived: false });
        }
        toast.success(`Class "${finalData.subject}" has been ${editingClass ? 'updated' : 'created'}.`);
        setIsFormDialogOpen(false);
    };

    const classesByDay = useMemo(() => {
      const grouped: Record<string, Class[]> = {};
      daysOfWeek.slice(1, 7).forEach(day => { grouped[day] = [] });
      classes?.forEach(c => {
          if (grouped[c.dayOfWeek]) grouped[c.dayOfWeek].push(c);
      });
      for(const day in grouped) {
          grouped[day].sort((a,b) => a.startTime.localeCompare(b.startTime));
      }
      return grouped;
    }, [classes]);

    const isLoading = isUserLoading || isProfileLoading || isClassesLoading || isFacultyLoading || areCoursesLoading || areRoomsLoading;

    if (isLoading) {
        return <TimetableSkeleton />;
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8 animate-fadeIn">
                 <div className="flex items-center justify-between mb-4">
                    <h1 className="text-2xl font-semibold">Timetable Management</h1>
                    <Button size="sm" onClick={handleAddNewClass}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Add New Class
                    </Button>
                </div>
                
                 {clashes && clashes.length > 0 && (
                    <Card className="mb-6 bg-amber-50 border-amber-200">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-amber-800"><AlertTriangle /> Active Schedule Clashes ({clashes.length})</CardTitle>
                             <CardDescription className="text-amber-700">The system has detected conflicts in your schedule. Please resolve them to ensure smooth operation.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="max-h-40 overflow-y-auto space-y-2">
                            {clashes.map((clash: any) => (
                                <Alert key={clash.id} variant="destructive" className="bg-white">
                                    <AlertTriangle className="h-4 w-4" />
                                    <AlertTitle className="text-sm">{clash.message}</AlertTitle>
                                </Alert>
                            ))}
                             </div>
                        </CardContent>
                    </Card>
                )}


                <Card className="animate-slideUpAndFade">
                    <CardHeader>
                        <CardTitle>{department} Department Timetable</CardTitle>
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
                                    ) : classesByDay[day]?.length > 0 ? (
                                        classesByDay[day].map(c => (
                                            <div key={c.id} className="border p-3 rounded-lg flex justify-between items-center">
                                                <div>
                                                    <p className="font-bold">{c.subject} ({c.courseCode})</p>
                                                    <p className="text-sm text-muted-foreground">{c.startTime}-{c.endTime} | {c.facultyName}</p>
                                                     <p className="text-xs text-muted-foreground">Room: {c.roomCode} | Year: {c.year}, Sec: {c.section}</p>
                                                </div>
                                                <div className="flex gap-2">
                                                    <Button variant="ghost" size="icon" onClick={() => handleEditClass(c)}><Edit className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="icon" onClick={() => handleArchiveClass(c.id, c.subject)}><Archive className="h-4 w-4 text-destructive" /></Button>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center text-muted-foreground py-16">No classes scheduled for {day}.</div>
                                    )}
                                </TabsContent>
                            ))}
                        </Tabs>
                    </CardContent>
                </Card>
            </main>
             <ClassFormDialog
                isOpen={isFormDialogOpen}
                onOpenChange={(isOpen) => {
                    if (!isOpen) setEditingClass(null);
                    setIsFormDialogOpen(isOpen);
                }}
                classData={editingClass}
                faculty={faculty || []}
                courses={courses || []}
                rooms={rooms || []}
                onSave={handleSaveClass}
                isLoading={isLoading}
            />
        </div>
    );
}
