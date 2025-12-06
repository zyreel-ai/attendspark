
'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MessageSquare, Send, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { useFirestore, useCollection, useCollectionGroup, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import BottomNavigation from '@/components/BottomNavigation';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

interface TimetableClass {
  id: string;
  department: string;
  year: string;
  section: string;
  facultyId: string;
}

interface StudentProfile {
    id: string;
    name: string;
    department: string;
    year: string;
    section: string;
    rollNo?: string;
    attendance?: number; 
    parentContacted?: boolean; // Mocked state
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
}

const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';
const isCountableStatus = (status: AttendanceRecord['status']) => isPresentStatus(status) || status === 'absent' || status === 'rejected';

export default function FacultyRemindersPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user } = useUser();
    const [contactedStatus, setContactedStatus] = useState<Record<string, boolean>>({});

    // 1. Find all classes taught by the current faculty
    const facultyClassesQuery = useMemoFirebase(() => {
        if (!firestore || !user?.uid) return null;
        return query(collection(firestore, 'timetable'), where('facultyId', '==', user.uid));
    }, [firestore, user]);
    const { data: facultyClasses, isLoading: classesLoading } = useCollection<TimetableClass>(facultyClassesQuery);

    // 2. From those classes, derive a list of unique student groups (dept, year, section)
    const studentGroups = useMemo(() => {
        if (!facultyClasses) return [];
        const groups = new Map<string, { department: string; year: string; section: string }>();
        facultyClasses.forEach(c => {
            const key = `${c.department}-${c.year}-${c.section}`;
            if (c.department && c.year && c.section && !groups.has(key)) {
                groups.set(key, { department: c.department, year: c.year, section: c.section });
            }
        });
        return Array.from(groups.values());
    }, [facultyClasses]);

    // 3. Fetch all students belonging to those groups
    // This is inefficient. We'll filter client side for now. A better approach needs composite queries or data duplication.
    const studentsQuery = useMemoFirebase(() => {
        if (!firestore || studentGroups.length === 0) return null;
        const departments = [...new Set(studentGroups.map(g => g.department))];
        if (departments.length === 0) return null;
        return query(collection(firestore, 'public_profiles'), where('role', '==', 'student'), where('department', 'in', departments));
    }, [firestore, studentGroups]);
    const { data: allStudents, isLoading: studentsLoading } = useCollection<StudentProfile>(studentsQuery);
    
    // 4. Filter students to only those in the faculty's specific classes
    const myStudents = useMemo(() => {
        if (!allStudents || studentGroups.length === 0) return [];
        return allStudents.filter(student => 
            studentGroups.some(group => 
                student.department === group.department && 
                student.year === group.year && 
                student.section === group.section
            )
        );
    }, [allStudents, studentGroups]);

    const myStudentIds = useMemo(() => myStudents.map(s => s.id), [myStudents]);
    
    // 5. Fetch all attendance for those specific students
    // This query is also inefficient and will be slow at scale.
    // For a production app, attendance data should be denormalized or aggregated.
    const attendanceQuery = useMemoFirebase(() => {
        if (!firestore || myStudentIds.length === 0) return null;
        return query(collectionGroup(firestore, 'attendance'), where('studentId', 'in', myStudentIds.slice(0,30)));
    }, [firestore, myStudentIds]);
    const { data: attendanceRecords, isLoading: attendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);

    // 6. Calculate attendance and find defaulters
    const defaulters = useMemo(() => {
        if (!myStudents.length || !attendanceRecords) return [];
        
        const studentStats: Record<string, { present: number; total: number }> = {};
        attendanceRecords.forEach(rec => {
            if (!isCountableStatus(rec.status)) return;
            if (!studentStats[rec.studentId]) studentStats[rec.studentId] = { present: 0, total: 0 };
            studentStats[rec.studentId].total++;
            if (isPresentStatus(rec.status)) studentStats[rec.studentId].present++;
        });

        return myStudents.map(student => {
            const stats = studentStats[student.id];
            if (!stats || stats.total < 5) return { ...student, attendance: 100 }; // Exclude students with few records
            const attendance = Math.round((stats.present / stats.total) * 100);
            return { ...student, attendance };
        }).filter(s => s.attendance < 75).sort((a,b) => a.attendance - b.attendance);
        
    }, [myStudents, attendanceRecords]);
    
    const isLoading = classesLoading || studentsLoading || attendanceLoading;

    const handleSendReminder = (studentId: string, studentName: string) => {
        toast.info(`Sending low attendance warning to ${studentName} and their parent.`);
        setContactedStatus(prev => ({ ...prev, [studentId]: true }));
    }

    const handleBulkSend = () => {
        const uncontacted = defaulters.filter(s => !contactedStatus[s.id]);
        if (uncontacted.length > 0) {
            toast.info(`Sending bulk warnings to ${uncontacted.length} students/parents.`);
            const newStatus = { ...contactedStatus };
            uncontacted.forEach(s => newStatus[s.id] = true);
            setContactedStatus(newStatus);
        } else {
            toast.success("All parents have already been contacted.");
        }
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 pb-20 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.push('/faculty/dashboard')} className="mb-4 w-fit">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold">Low Attendance Reminders</h1>
                        <p className="text-muted-foreground">Manage and send warnings to students with attendance below 75%.</p>
                    </div>
                    <Button onClick={handleBulkSend} disabled={isLoading || defaulters.length === 0}>
                        <Send className="mr-2 h-4 w-4" /> Send Bulk Reminders
                    </Button>
                </div>
                
                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <UserX className="h-5 w-5 text-destructive" />
                            Defaulter List ({defaulters.length})
                        </CardTitle>
                        <CardDescription>
                            This list shows students in your classes who are below the 75% attendance threshold.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="border rounded-md">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Student</TableHead>
                                        <TableHead>Attendance</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {isLoading && Array.from({length: 3}).map((_, i) => <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-10 w-full" /></TableCell></TableRow>)}
                                    {!isLoading && defaulters.length === 0 && (
                                        <TableRow><TableCell colSpan={4} className="h-24 text-center">No defaulters found in your classes.</TableCell></TableRow>
                                    )}
                                    {!isLoading && defaulters.map(student => {
                                        const isContacted = !!contactedStatus[student.id];
                                        return (
                                        <TableRow key={student.id}>
                                            <TableCell>
                                                <div className="font-medium">{student.name}</div>
                                                <div className="text-xs text-muted-foreground">{student.rollNo || student.id.substring(0,8)}</div>
                                            </TableCell>
                                            <TableCell className="font-bold text-red-600">{student.attendance}%</TableCell>
                                            <TableCell>
                                                {isContacted ? 
                                                    <span className="text-sm text-green-600">Contacted</span> : 
                                                    <span className="text-sm text-yellow-600">Pending</span>
                                                }
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button 
                                                    variant="outline" 
                                                    size="sm" 
                                                    onClick={() => handleSendReminder(student.id, student.name)} 
                                                    disabled={isContacted}
                                                >
                                                    <MessageSquare className="mr-2 h-4 w-4" /> 
                                                    {isContacted ? 'Sent' : 'Send'}
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )})}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}
