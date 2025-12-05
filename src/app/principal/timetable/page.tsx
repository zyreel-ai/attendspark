
'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection, addDocumentNonBlocking, updateDocumentNonBlocking, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Archive, PlusCircle, Edit } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { ClassFormDialog } from '@/components/admin/ClassFormDialog';
import { Badge } from '@/components/ui/badge';
import type { Course } from '../courses/page';
import type { Room } from '../rooms/page';


interface User {
  id: string;
  name: string;
  role: string;
}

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

export const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const attendanceModeMap: Record<NonNullable<Class['mode']>, string> = {
    'qr-only': 'QR Only',
    'qr+ultrasonic': 'Hybrid',
    'ultrasonic-only': 'Ultrasonic'
};

export default function TimetablePage() {
    const firestore = useFirestore();
    const router = useRouter();

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingClass, setEditingClass] = useState<Class | null>(null);

    const facultyQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'faculty')) : null, [firestore]);
    const { data: faculty, isLoading: isFacultyLoading } = useCollection<User>(facultyQuery);

    const coursesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'courses')) : null, [firestore]);
    const { data: courses, isLoading: areCoursesLoading } = useCollection<Course>(coursesQuery);

    const roomsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'rooms')) : null, [firestore]);
    const { data: rooms, isLoading: areRoomsLoading } = useCollection<Room>(roomsQuery);

    const classesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'timetable'), where('archived', '!=', true)) : null, [firestore]);
    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);
    
    const handleAddNewClass = () => {
        setEditingClass(null);
        setIsDialogOpen(true);
    }

    const handleEditClass = (classData: Class) => {
        setEditingClass(classData);
        setIsDialogOpen(true);
    };

    const handleArchiveClass = (classId: string, className: string) => {
        if (!firestore) return;
        if(window.confirm('Are you sure you want to archive this class? This will hide it from all timetables but preserve analytics data.')) {
            updateDocumentNonBlocking(doc(firestore, 'timetable', classId), { archived: true });
            toast.success(`Class "${className}" has been archived.`);
        }
    };

    const handleSaveClass = (classData: Omit<Class, 'id' | 'archived'>) => {
        if (!firestore) return;
        
        const finalClassData = { ...classData };

        if (editingClass) { // Update existing class
            const classDocRef = doc(firestore, 'timetable', editingClass.id);
            updateDocumentNonBlocking(classDocRef, finalClassData);
            toast.success(`Class "${classData.subject}" has been updated.`);
        } else { // Create new class
            addDocumentNonBlocking(collection(firestore, 'timetable'), { ...finalClassData, archived: false });
            toast.success(`Class "${classData.subject}" has been added.`);
        }
        setIsDialogOpen(false);
        setEditingClass(null);
    };

    const isLoading = isClassesLoading || isFacultyLoading || areCoursesLoading || areRoomsLoading;

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                 <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Master Timetable</h1>
                    <Button size="sm" onClick={handleAddNewClass}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New Class
                    </Button>
                </div>
                
                <Card className="animate-slideUpAndFade">
                    <CardHeader>
                        <CardTitle>All Scheduled Classes</CardTitle>
                        <CardDescription>View, create, edit, and manage all scheduled classes for the institution.</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-2">
                        <div className="border rounded-md overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Class</TableHead>
                                    <TableHead className="hidden sm:table-cell">Faculty</TableHead>
                                    <TableHead className="hidden md:table-cell">Schedule</TableHead>
                                    <TableHead className="hidden lg:table-cell">Audience</TableHead>
                                    <TableHead>Mode</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i} className="animate-pulse">
                                        <TableCell colSpan={6}><Skeleton className="h-10 w-full" /></TableCell>
                                    </TableRow>
                                ))}
                                {!isLoading && classes?.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                            No classes scheduled yet.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    classes?.sort((a,b) => daysOfWeek.indexOf(a.dayOfWeek) - daysOfWeek.indexOf(b.dayOfWeek) || a.startTime.localeCompare(b.startTime)).map(c => (
                                        <TableRow key={c.id}>
                                            <TableCell>
                                                <div className="font-medium">{c.subject}</div>
                                                <div className="text-sm text-muted-foreground">{c.courseCode}</div>
                                            </TableCell>
                                            <TableCell className="hidden sm:table-cell">{c.facultyName}</TableCell>
                                            <TableCell className="hidden md:table-cell">{c.dayOfWeek}, {c.startTime} - {c.endTime}</TableCell>
                                            <TableCell className="hidden lg:table-cell">
                                                <div className="text-sm font-medium">{c.department || 'N/A'}</div>
                                                <div className="text-sm text-muted-foreground">Yr: {c.year || 'N/A'}, Sec: {c.section || 'N/A'}</div>
                                                <div className="text-xs text-muted-foreground">Room: {c.roomCode || 'N/A'}</div>
                                            </TableCell>
                                             <TableCell>
                                                {c.mode ? <Badge variant="secondary">{attendanceModeMap[c.mode] || c.mode}</Badge> : <Badge variant="outline">Not Set</Badge>}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="icon" onClick={() => handleEditClass(c)} title="Edit Class">
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" onClick={() => handleArchiveClass(c.id, c.subject)} title="Archive Class">
                                                    <Archive className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        </div>
                    </CardContent>
                </Card>
            </main>
             <ClassFormDialog
                isOpen={isDialogOpen}
                onOpenChange={(isOpen) => {
                    if (!isOpen) {
                        setEditingClass(null);
                    }
                    setIsDialogOpen(isOpen);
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
