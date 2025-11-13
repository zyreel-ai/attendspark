'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Header from '@/components/Header';
import { Trash2, PlusCircle, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

interface User {
  id: string;
  name: string;
  role: string;
}

interface Class {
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

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function TimetablePage() {
    const firestore = useFirestore();
    const router = useRouter();

    const [subject, setSubject] = useState('');
    const [courseCode, setCourseCode] = useState('');
    const [facultyId, setFacultyId] = useState('');
    const [dayOfWeek, setDayOfWeek] = useState('');
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');

    const facultyQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), where('role', '==', 'faculty'));
    }, [firestore]);
    const { data: faculty, isLoading: isFacultyLoading } = useCollection<User>(facultyQuery);

    const classesQuery = useMemo(() => {
        if (!firestore) return null;
        // Only show classes that are not archived
        return query(collection(firestore, 'classes'), where('archived', '!=', true));
    }, [firestore]);
    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    const handleAddClass = () => {
        const selectedFaculty = faculty?.find(f => f.id === facultyId);

        if (!subject || !courseCode || !selectedFaculty || !dayOfWeek || !startTime || !endTime) {
            toast.error('Please fill out all fields.');
            return;
        }

        if (!firestore) return;

        const classData = {
            subject,
            courseCode,
            facultyId: selectedFaculty.id,
            facultyName: selectedFaculty.name,
            dayOfWeek,
            startTime,
            endTime,
            archived: false,
        };

        addDocumentNonBlocking(collection(firestore, 'classes'), classData);
        toast.success(`Class "${subject}" has been added.`);
        // Reset form
        setSubject(''); setCourseCode(''); setFacultyId(''); setDayOfWeek(''); setStartTime(''); setEndTime('');
    };
    
    const handleDeleteClass = (classId: string, className: string) => {
        if (!firestore) return;
        if(confirm('Are you sure you want to delete this class? This will hide it from all timetables.')) {
            // Soft delete by marking as archived
            updateDocumentNonBlocking(doc(firestore, 'classes', classId), { archived: true });
            toast.success(`Class "${className}" has been deleted.`);
        }
    };

    return (
        <div className="flex min-h-screen w-full flex-col">
            <Header />
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard')} className="w-fit">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                <div className="grid gap-8 lg:grid-cols-3">
                    <div className="lg:col-span-1 animate-slideUpAndFade">
                        <Card>
                            <CardHeader>
                                <CardTitle>Add New Class</CardTitle>
                                <CardDescription>Create a new entry in the weekly timetable.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4 pt-6">
                                <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject Name" />
                                <Input value={courseCode} onChange={e => setCourseCode(e.target.value)} placeholder="Course Code" />
                                <Select onValueChange={setFacultyId} value={facultyId}>
                                    <SelectTrigger><SelectValue placeholder="Select Faculty" /></SelectTrigger>
                                    <SelectContent>
                                        {isFacultyLoading ? <SelectItem disabled value="loading">Loading...</SelectItem> : faculty?.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <Select onValueChange={setDayOfWeek} value={dayOfWeek}>
                                    <SelectTrigger><SelectValue placeholder="Select Day of Week" /></SelectTrigger>
                                    <SelectContent>
                                        {daysOfWeek.map(day => <SelectItem key={day} value={day}>{day}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="start-time">Start Time</Label>
                                        <Input id="start-time" type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="end-time">End Time</Label>
                                        <Input id="end-time" type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
                                    </div>
                                </div>
                                <Button onClick={handleAddClass} className="w-full">
                                    <PlusCircle className="mr-2 h-4 w-4" /> Add to Timetable
                                </Button>
                            </CardContent>
                        </Card>
                    </div>

                    <Card className="lg:col-span-2 animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                        <CardHeader>
                            <CardTitle>Weekly Timetable</CardTitle>
                             <CardDescription>View and manage all scheduled classes.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Subject</TableHead>
                                        <TableHead className="hidden sm:table-cell">Faculty</TableHead>
                                        <TableHead className="hidden md:table-cell">Day & Time</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {isClassesLoading && Array.from({ length: 3 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell>
                                        </TableRow>
                                    ))}
                                    {!isClassesLoading && classes?.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center text-muted-foreground py-8">No classes scheduled yet.</TableCell>
                                        </TableRow>
                                    ) : (
                                        classes?.map(c => (
                                            <TableRow key={c.id}>
                                                <TableCell>
                                                    <div className="font-medium">{c.subject}</div>
                                                    <div className="text-sm text-muted-foreground">{c.courseCode}</div>
                                                    <div className="text-sm text-muted-foreground md:hidden">{c.dayOfWeek}, {c.startTime} - {c.endTime}</div>
                                                </TableCell>
                                                <TableCell className="hidden sm:table-cell">{c.facultyName}</TableCell>
                                                <TableCell className="hidden md:table-cell">{c.dayOfWeek}, {c.startTime} - {c.endTime}</TableCell>
                                                <TableCell className="text-right">
                                                    <Button variant="ghost" size="icon" onClick={() => handleDeleteClass(c.id, c.subject)}>
                                                        <Trash2 className="h-4 w-4 text-red-500" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
