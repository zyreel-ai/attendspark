
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useFirestore, useCollection, addDocumentNonBlocking, updateDocumentNonBlocking, useMemoFirebase } from '@/firebase';
import { collection, query, doc, deleteDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PlusCircle, Edit, Trash2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface Course {
    id: string;
    code: string;
    title: string;
    department?: string;
}

function CourseFormDialog({ isOpen, onOpenChange, course, onSave }: { isOpen: boolean, onOpenChange: (open: boolean) => void, course: Course | null, onSave: (data: Omit<Course, 'id'>) => void }) {
    const [code, setCode] = useState('');
    const [title, setTitle] = useState('');
    const [department, setDepartment] = useState('');
    
    useEffect(() => {
        if (course) {
            setCode(course.code);
            setTitle(course.title);
            setDepartment(course.department || '');
        } else {
            setCode('');
            setTitle('');
            setDepartment('');
        }
    }, [course]);

    const handleSave = () => {
        if (!code || !title) {
            toast.error("Course Code and Title are required.");
            return;
        }
        onSave({ code, title, department });
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{course ? 'Edit Course' : 'Add New Course'}</DialogTitle>
                    <DialogDescription>Fill in the details for the course.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="code">Course Code</Label>
                        <Input id="code" value={code} onChange={e => setCode(e.target.value)} placeholder="e.g., CS-101" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="title">Course Title</Label>
                        <Input id="title" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Introduction to Computer Science" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="department">Department</Label>
                        <Input id="department" value={department} onChange={e => setDepartment(e.target.value)} placeholder="e.g., Computer Science" />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save Course</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}


export default function CoursesPage() {
    const firestore = useFirestore();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingCourse, setEditingCourse] = useState<Course | null>(null);

    const coursesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'courses')) : null, [firestore]);
    const { data: courses, isLoading } = useCollection<Course>(coursesQuery);

    const handleAddNew = () => {
        setEditingCourse(null);
        setIsDialogOpen(true);
    };

    const handleEdit = (course: Course) => {
        setEditingCourse(course);
        setIsDialogOpen(true);
    };

    const handleDelete = async (course: Course) => {
        if (!firestore) return;
        if (window.confirm(`Are you sure you want to delete the course "${course.title}"? This cannot be undone.`)) {
            try {
                await deleteDoc(doc(firestore, 'courses', course.id));
                toast.success(`Course "${course.title}" has been deleted.`);
            } catch (error) {
                console.error("Error deleting course: ", error);
                toast.error("Failed to delete course.");
            }
        }
    };

    const handleSave = (courseData: Omit<Course, 'id'>) => {
        if (!firestore) return;
        if (editingCourse) {
            updateDocumentNonBlocking(doc(firestore, 'courses', editingCourse.id), courseData);
            toast.success(`Course "${courseData.title}" has been updated.`);
        } else {
            addDocumentNonBlocking(collection(firestore, 'courses'), courseData);
            toast.success(`Course "${courseData.title}" has been added.`);
        }
        setIsDialogOpen(false);
    };

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Course Management</h1>
                    <Button size="sm" onClick={handleAddNew}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New Course
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>All Courses</CardTitle>
                        <CardDescription>Manage the master list of all courses offered by the institution.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Code</TableHead>
                                    <TableHead>Title</TableHead>
                                    <TableHead>Department</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                                ))}
                                {!isLoading && courses?.map(course => (
                                    <TableRow key={course.id}>
                                        <TableCell>{course.code}</TableCell>
                                        <TableCell>{course.title}</TableCell>
                                        <TableCell>{course.department}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" onClick={() => handleEdit(course)}><Edit className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDelete(course)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                         {!isLoading && courses?.length === 0 && (
                            <div className="text-center p-8 text-muted-foreground">No courses found.</div>
                        )}
                    </CardContent>
                </Card>
            </main>
             <CourseFormDialog
                isOpen={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                course={editingCourse}
                onSave={handleSave}
            />
        </div>
    );
}

    