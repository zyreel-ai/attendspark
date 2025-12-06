'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Slider } from '@/components/ui/slider';
import { UserX, MessageSquare, Download, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useFirestore, useCollection, useMemoFirebase, useCollectionGroup } from '@/firebase';
import { collection, query, where, collectionGroup } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

interface StudentProfile {
    id: string;
    name: string;
    role: 'student';
    department: string;
    rollNo?: string;
    attendance?: number;
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
}

const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';
const isCountableStatus = (status: AttendanceRecord['status']) => isPresentStatus(status) || status === 'absent' || status === 'rejected';


export default function DefaultersPage() {
    const firestore = useFirestore();
    const [threshold, setThreshold] = useState(75);

    const studentsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'student')) : null, [firestore]);
    const { data: allStudents, isLoading: studentsLoading } = useCollection<StudentProfile>(studentsQuery);

    const attendanceQuery = useMemoFirebase(() => firestore ? collectionGroup(firestore, 'attendance') : null, [firestore]);
    const { data: attendanceRecords, isLoading: attendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);

    const studentAttendanceData = useMemo(() => {
        if (!allStudents || !attendanceRecords) return [];
        
        const studentStats: Record<string, { present: number, total: number }> = {};
        
        attendanceRecords.forEach(rec => {
            if (!isCountableStatus(rec.status)) return;
            if (!studentStats[rec.studentId]) {
                studentStats[rec.studentId] = { present: 0, total: 0 };
            }
            studentStats[rec.studentId].total++;
            if(isPresentStatus(rec.status)) {
                studentStats[rec.studentId].present++;
            }
        });

        return allStudents.map(student => {
            const stats = studentStats[student.id];
            if (!stats || stats.total < 10) return { ...student, attendance: 100 }; // Only consider students with enough data
            const attendance = Math.round((stats.present / stats.total) * 100);
            return { ...student, attendance };
        });
    }, [allStudents, attendanceRecords]);

    const defaulters = useMemo(() => studentAttendanceData.filter(s => s.attendance < threshold).sort((a,b) => a.attendance - b.attendance), [threshold, studentAttendanceData]);

    const handleBulkWarning = () => {
        if (defaulters.length === 0) return;
        toast.info(`Sending warning messages to ${defaulters.length} students and their parents.`);
    };

    const isLoading = studentsLoading || attendanceLoading;

    const criticalDefaulters = useMemo(() => studentAttendanceData.filter(s => s.attendance < 65).length, [studentAttendanceData]);
    const totalDefaulters = useMemo(() => studentAttendanceData.filter(s => s.attendance < 75).length, [studentAttendanceData]);


    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Defaulter Management</h1>
                    <p className="text-muted-foreground">Monitor and take action on students with low attendance across all departments.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Defaulters (&lt;75%)</CardTitle>
                        <UserX className="h-4 w-4 text-destructive" />
                    </CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold">{totalDefaulters}</div>}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Critical Defaulters (&lt;65%)</CardTitle>
                        <UserX className="h-4 w-4 text-red-700" />
                    </CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold text-red-700">{criticalDefaulters}</div>}</CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold">{allStudents?.length || 0}</div>}</CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <CardTitle>Defaulter List</CardTitle>
                            <CardDescription>Adjust the slider to change the attendance threshold.</CardDescription>
                        </div>
                        <div className="flex items-center gap-4 w-full sm:w-auto">
                            <Slider value={[threshold]} onValueChange={(v) => setThreshold(v[0])} max={90} min={50} step={1} className="w-full sm:w-64" />
                            <span className="text-lg font-bold w-16 text-center">{threshold}%</span>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex justify-end gap-2 mb-4">
                        <Button variant="destructive" onClick={handleBulkWarning} disabled={defaulters.length === 0 || isLoading}><MessageSquare className="mr-2 h-4 w-4" /> Bulk Warn</Button>
                        <Button disabled={defaulters.length === 0 || isLoading}><Download className="mr-2 h-4 w-4" /> Export List</Button>
                    </div>
                    <div className="border rounded-md">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student Name</TableHead>
                                <TableHead>Roll Number</TableHead>
                                <TableHead>Department</TableHead>
                                <TableHead className="text-right">Attendance</TableHead>
                                <TableHead className="text-center">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading && Array.from({length:5}).map((_, i) => <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                            {!isLoading && defaulters.length > 0 ? defaulters.map(student => (
                                <TableRow key={student.id}>
                                    <TableCell className="font-medium">{student.name}</TableCell>
                                    <TableCell>{student.rollNo || 'N/A'}</TableCell>
                                    <TableCell>{student.department}</TableCell>
                                    <TableCell className={`text-right font-bold ${student.attendance < 65 ? 'text-red-600' : 'text-yellow-600'}`}>{student.attendance}%</TableCell>
                                    <TableCell className="text-center">
                                        <Button variant="ghost" size="sm">View Profile</Button>
                                    </TableCell>
                                </TableRow>
                            )) : (
                                !isLoading && <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                        No students found below {threshold}%.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
