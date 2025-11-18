
'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, PlusCircle, ArrowLeft, Edit } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { ClassFormDialog } from '@/components/admin/ClassFormDialog';
import { Badge } from '@/components/ui/badge';

interface User {
  id: string;
  name: string;
  role: string;
}

export interface Class {
    id: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    archived?: boolean;
    mode?: "qr-only" | "qr+ultrasonic" | "ultrasonic-only";
    room?: string;
    year?: string;
    section?: string;
    department?: string;
}

export const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function TimetablePage() {
    const firestore = useFirestore();
    const router = useRouter();

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingClass, setEditingClass] = useState<Class | null>(null);

    const facultyQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), where('role', '==', 'faculty'));
    }, [firestore]);
    const { data: faculty, isLoading: isFacultyLoading } = useCollection<User>(facultyQuery);

    const classesQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'classes'), where('archived', '!=', true));
    }, [firestore]);
    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);
    
    const handleAddNewClass = () => {
        setEditingClass(null);
        setIsDialogOpen(true);
    }

    const handleEditClass = (classData: Class) => {
        setEditingClass(classData);
        setIsDialogOpen(true);
    };

    const handleDeleteClass = (classId: string, className: string) => {
        if (!firestore) return;
        if(window.confirm('Are you sure you want to archive this class? This will hide it from all timetables but preserve analytics data.')) {
            updateDocumentNonBlocking(doc(firestore, 'classes', classId), { archived: true });
            toast.success(`Class "${className}" has been archived.`);
        }
    };

    const handleSaveClass = (classData: Omit<Class, 'id' | 'facultyName' | 'archived'>) => {
        if (!firestore) return;

        // Validation from user prompt
        if (!classData.subject || !classData.courseCode || !classData.facultyId || !classData.dayOfWeek || !classData.startTime || !classData.endTime) {
            toast.error("Please fill out all mandatory fields.");
            return;
        }
        if (new Date(`1970-01-01T${classData.endTime}`) <= new Date(`1970-01-01T${classData.startTime}`)) {
            toast.error("End time must be after start time.");
            return;
        }

        const selectedFaculty = faculty?.find(f => f.id === classData.facultyId);
        if (!selectedFaculty) {
            toast.error("Selected faculty not found.");
            return;
        }

        const finalClassData = {
            ...classData,
            facultyName: selectedFaculty.name,
        };

        if (editingClass) { // Update existing class
            const classDocRef = doc(firestore, 'classes', editingClass.id);
            updateDocumentNonBlocking(classDocRef, finalClassData);
            toast.success(`Class "${classData.subject}" has been updated.`);
        } else { // Create new class
            addDocumentNonBlocking(collection(firestore, 'classes'), { ...finalClassData, archived: false });
            toast.success(`Class "${classData.subject}" has been added.`);
        }
        setIsDialogOpen(false);
        setEditingClass(null);
    };
    
    const attendanceModeMap = {
        'qr-only': 'QR',
        'qr+ultrasonic': 'QR + Ultrasonic',
        'ultrasonic-only': 'Ultrasonic'
    };


    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                 <div className="flex items-center justify-between">
                    <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard')} className="w-fit">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Dashboard
                    </Button>
                    <Button size="sm" onClick={handleAddNewClass}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New Class
                    </Button>
                </div>
                
                <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                    <CardHeader>
                        <CardTitle>Master Timetable</CardTitle>
                        <CardDescription>View, create, edit, and manage all scheduled classes for the institution.</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-2">
                        <div className="border rounded-md overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Subject</TableHead>
                                    <TableHead className="hidden sm:table-cell">Faculty</TableHead>
                                    <TableHead className="hidden md:table-cell">Schedule</TableHead>
                                    <TableHead className="hidden lg:table-cell">Details</TableHead>
                                    <TableHead>Mode</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isClassesLoading && Array.from({ length: 3 }).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell colSpan={6}><Skeleton className="h-8 w-full" /></TableCell>
                                    </TableRow>
                                ))}
                                {!isClassesLoading && classes?.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">No classes scheduled yet.</TableCell>
                                    </TableRow>
                                ) : (
                                    classes?.map(c => (
                                        <TableRow key={c.id}>
                                            <TableCell>
                                                <div className="font-medium">{c.subject}</div>
                                                <div className="text-sm text-muted-foreground">{c.courseCode}</div>
                                            </TableCell>
                                            <TableCell className="hidden sm:table-cell">{c.facultyName}</TableCell>
                                            <TableCell className="hidden md:table-cell">{c.dayOfWeek}, {c.startTime} - {c.endTime}</TableCell>
                                            <TableCell className="hidden lg:table-cell">
                                                <div className="text-sm">Dept: {c.department || 'N/A'}</div>
                                                <div className="text-sm text-muted-foreground">Yr: {c.year || 'N/A'}, Sec: {c.section || 'N/A'}</div>
                                                <div className="text-sm text-muted-foreground">Room: {c.room || 'N/A'}</div>
                                            </TableCell>
                                             <TableCell>
                                                {c.mode ? <Badge variant="secondary">{attendanceModeMap[c.mode] || c.mode}</Badge> : <Badge variant="outline">Not Set</Badge>}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="icon" onClick={() => handleEditClass(c)} title="Edit Class">
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" onClick={() => handleDeleteClass(c.id, c.subject)} title="Archive Class">
                                                    <Trash2 className="h-4 w-4 text-destructive" />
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
                onSave={handleSaveClass}
                isFacultyLoading={isFacultyLoading}
            />
        </div>
    );
}
