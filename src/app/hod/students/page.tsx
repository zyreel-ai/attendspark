'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { User, UserX, AlertTriangle, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, collectionGroup } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';

interface UserProfile {
    id: string;
    name: string;
    role: 'student' | 'faculty' | 'admin';
    department?: string;
    rollNo?: string;
    year?: string;
    section?: string;
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
}

const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';
const isCountableStatus = (status: AttendanceRecord['status']) => isPresentStatus(status) || status === 'absent' || status === 'rejected';


const riskColors: Record<string, 'destructive' | 'secondary' | 'default'> = {
    High: 'destructive',
    Medium: 'secondary',
    Low: 'default',
};

export default function HODStudentsPage() {
    const firestore = useFirestore();
    const { user } = useUser();

    const [yearFilter, setYearFilter] = useState('all');
    const [sectionFilter, setSectionFilter] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');

    const hodProfileQuery = useMemoFirebase(() => firestore && user ? query(collection(firestore, 'users'), where('__name__', '==', user.uid)) : null, [firestore, user]);
    const { data: hodProfileData, isLoading: hodProfileLoading } = useCollection<UserProfile>(hodProfileQuery);
    const hodDepartment = hodProfileData?.[0]?.department;

    const studentsQuery = useMemoFirebase(() => {
        if (!firestore || !hodDepartment) return null;
        return query(collection(firestore, 'public_profiles'), where('role', '==', 'student'), where('department', '==', hodDepartment));
    }, [firestore, hodDepartment]);
    const { data: allStudents, isLoading: studentsLoading } = useCollection<UserProfile>(studentsQuery);

    const studentIdsInDept = useMemo(() => allStudents?.map(s => s.id) || [], [allStudents]);
    
    const attendanceQuery = useMemoFirebase(() => {
        if (!firestore || studentIdsInDept.length === 0) return null;
        return query(collectionGroup(firestore, 'attendance'), where('studentId', 'in', studentIdsInDept));
    }, [firestore, studentIdsInDept]);
    const { data: attendanceRecords, isLoading: attendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);
    
    const studentStats = useMemo(() => {
        if (!allStudents || !attendanceRecords) return [];

        const statsMap: Record<string, { present: number, total: number }> = {};
        attendanceRecords.forEach(rec => {
            if (!isCountableStatus(rec.status)) return;
            if (!statsMap[rec.studentId]) statsMap[rec.studentId] = { present: 0, total: 0 };
            statsMap[rec.studentId].total++;
            if (isPresentStatus(rec.status)) statsMap[rec.studentId].present++;
        });

        return allStudents.map(student => {
            const stats = statsMap[student.id];
            const attendance = stats && stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 100;
            let risk = 'Low';
            if (attendance < 65) risk = 'High';
            else if (attendance < 75) risk = 'Medium';
            return { ...student, attendance, risk };
        });

    }, [allStudents, attendanceRecords]);

    const filteredStudents = useMemo(() => {
        return studentStats.filter(s => {
            const yearMatch = yearFilter === 'all' || s.year === yearFilter;
            const sectionMatch = sectionFilter === 'all' || s.section === sectionFilter;
            const searchMatch = !searchTerm || s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.rollNo?.toLowerCase().includes(searchTerm.toLowerCase());
            return yearMatch && sectionMatch && searchMatch;
        });
    }, [studentStats, yearFilter, sectionFilter, searchTerm]);

    const isLoading = hodProfileLoading || studentsLoading || attendanceLoading;

    const totalDefaulters = studentStats.filter(s => s.attendance < 75).length;
    const atRiskStudents = studentStats.filter(s => s.attendance < 65).length;
    const departmentAvgAttendance = studentStats.length > 0 ? Math.round(studentStats.reduce((acc, s) => acc + s.attendance, 0) / studentStats.length) : 0;
    
    const uniqueYears = useMemo(() => ['all', ...new Set(allStudents?.map(s => s.year).filter(Boolean) as string[])], [allStudents]);
    const uniqueSections = useMemo(() => ['all', ...new Set(allStudents?.map(s => s.section).filter(Boolean) as string[])], [allStudents]);

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Student Performance</h1>
                <p className="text-muted-foreground">Monitor student academic attendance and identify problem areas.</p>
            </div>
            
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Department Avg. Attendance</CardTitle></CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12"/> : <div className="text-2xl font-bold">{departmentAvgAttendance}%</div>}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total Defaulters (&lt;75%)</CardTitle></CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12"/> : <div className="text-2xl font-bold text-yellow-600">{totalDefaulters}</div>}</CardContent>
                </Card>
                 <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">At-Risk Students (&lt;65%)</CardTitle></CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12"/> : <div className="text-2xl font-bold text-red-600">{atRiskStudents}</div>}</CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader className="flex-col sm:flex-row justify-between items-center">
                    <div>
                        <CardTitle>Student List</CardTitle>
                        <CardDescription>All students in your department.</CardDescription>
                    </div>
                     <div className="flex flex-wrap gap-2 mt-4 sm:mt-0">
                         <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Search name or roll no..." className="pl-8" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                         </div>
                        <Select value={yearFilter} onValueChange={setYearFilter}>
                            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Filter by Year..." /></SelectTrigger>
                            <SelectContent>
                                {uniqueYears.map(y => <SelectItem key={y} value={y}>{y === 'all' ? 'All Years' : y}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select value={sectionFilter} onValueChange={setSectionFilter}>
                            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Filter by Section..." /></SelectTrigger>
                             <SelectContent>
                               {uniqueSections.map(s => <SelectItem key={s} value={s}>{s === 'all' ? 'All Sections' : `Section ${s}`}</SelectItem>)}
                            </SelectContent>
                        </Select>
                     </div>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student Name</TableHead>
                                    <TableHead>Roll No</TableHead>
                                    <TableHead>Section</TableHead>
                                    <TableHead>Attendance %</TableHead>
                                    <TableHead>Risk</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({ length: 5 }).map((_, i) => <TableRow key={i}><TableCell colSpan={6}><Skeleton className="h-10 w-full"/></TableCell></TableRow>)}
                                {!isLoading && filteredStudents.length === 0 && <TableRow><TableCell colSpan={6} className="h-24 text-center">No students found for the selected filters.</TableCell></TableRow>}
                                {!isLoading && filteredStudents.map(student => (
                                    <TableRow key={student.id}>
                                        <TableCell className="font-medium">{student.name}</TableCell>
                                        <TableCell>{student.rollNo || 'N/A'}</TableCell>
                                        <TableCell>{student.section}</TableCell>
                                        <TableCell className={`font-bold ${student.attendance < 75 ? 'text-yellow-600' : 'text-green-600'}`}>{student.attendance}%</TableCell>
                                        <TableCell><Badge variant={riskColors[student.risk]}>{student.risk}</Badge></TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="sm">View Profile</Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

        </main>
    );
}
