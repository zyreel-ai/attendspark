'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, updateDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { QrCode, Edit, ArrowLeft, PlusCircle, Trash2 } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { ClassFormDialog } from '@/components/admin/ClassFormDialog';
import { toast } from 'sonner';

export const dynamic = 'force-dynamic';

const mockUser = {
  uid: 'mock_faculty_id',
  displayName: 'Faculty Member',
};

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
}

function PageLoadingSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 overflow-y-auto pb-20 p-4 md:p-8">
                 <div className="flex flex-col gap-4">
                    <Card>
                        <CardHeader>
                            <Skeleton className="h-8 w-48" />
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                            <Skeleton className="h-32 w-full" />
                            <Skeleton className="h-32 w-full" />
                            <Skeleton className="h-32 w-full" />
                            <Skeleton className="h-32 w-full" />
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    )
}

export default function FacultyTimetablePage() {
    const router = useRouter();
    const firestore = useFirestore();
    const user = mockUser;

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingClass, setEditingClass] = useState<Class | null>(null);

     const classesQuery = useMemo(() => {
        if (!firestore || !user) return null;
        return query(
            collection(firestore, 'classes'), 
            where('facultyId', '==', user.uid),
            where('archived', '!=', true)
        );
    }, [firestore, user]);

    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    const handleAddNewClass = () => {
        setEditingClass(null);
        setIsDialogOpen(true);
    };

    const handleEditClass = (classData: Class) => {
        setEditingClass(classData);
        setIsDialogOpen(true);
    };

    const handleDeleteClass = (classId: string, className: string) => {
        if (!firestore) return;
        if(window.confirm(`Are you sure you want to delete "${className}"? This action is permanent.`)) {
            // Soft delete by archiving
            updateDocumentNonBlocking(doc(firestore, 'classes', classId), { archived: true });
            toast.success(`Class "${className}" has been archived.`);
        }
    };

    const handleSaveClass = (classData: Omit<Class, 'id' | 'facultyName' | 'archived'>) => {
        if (!firestore || !user) return;

        const finalClassData = {
            ...classData,
            facultyId: user.uid, // Always assign to current faculty
            facultyName: user.displayName,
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


    if (isClassesLoading) {
        return <PageLoadingSkeleton />;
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

                <Card>
                    <CardHeader>
                        <CardTitle>My Weekly Timetable</CardTitle>
                        <CardDescription>Manage your classes and start attendance sessions.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-grow flex flex-col">
                        <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                            {classes && classes.length > 0 ? (
                                classes.sort((a,b) => a.subject.localeCompare(b.subject)).map(c => (
                                    <div key={c.id} className="flex flex-col justify-between rounded-lg border p-4 bg-card hover:bg-muted/50 transition-colors">
                                        <div>
                                            <h3 className="font-semibold">{c.subject}</h3>
                                            <p className="text-sm text-muted-foreground">
                                                {c.courseCode}
                                            </p>
                                            <p className="text-sm text-muted-foreground mt-1">
                                                {c.dayOfWeek}, {c.startTime} - {c.endTime}
                                            </p>
                                        </div>
                                        <div className="mt-4 flex flex-col sm:flex-row justify-end gap-2">
                                             <Button size="sm" variant="ghost" className="w-full sm:w-auto" onClick={() => handleEditClass(c)}>
                                                <Edit className="mr-2 h-4 w-4" />
                                                Edit
                                            </Button>
                                             <Button size="sm" variant="ghost" className="w-full sm:w-auto text-destructive hover:text-destructive" onClick={() => handleDeleteClass(c.id, c.subject)}>
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                Delete
                                            </Button>
                                            <Button size="sm" className="w-full sm:w-auto" onClick={() => router.push(`/faculty/attendance?classId=${c.id}&subject=${encodeURIComponent(c.subject)}&courseCode=${encodeURIComponent(c.courseCode)}&duration=10`)}>
                                                <QrCode className="mr-2 h-4 w-4" />
                                                Start Session
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="col-span-1 md:col-span-2 text-center text-muted-foreground py-8">
                                    You haven't added any classes yet. Click "Add New Class" to begin.
                                </p>
                            )}
                        </div>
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
                // Faculty can only assign classes to themselves, so we pass a mock list
                faculty={[{ id: user.uid, name: user.displayName }]} 
                isFacultyLoading={false}
                onSave={handleSaveClass}
            />
        </div>
    );
}
