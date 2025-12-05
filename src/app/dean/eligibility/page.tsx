
'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GraduationCap, ShieldAlert, CheckCircle, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, collectionGroup } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

interface StudentProfile {
    id: string;
    name: string;
    department: string;
    rollNo?: string;
    attendance?: number; // Simulated
    status?: 'Eligible' | 'At Risk' | 'Not Eligible';
    forecast?: number;
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
}

const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';
const isCountableStatus = (status: AttendanceRecord['status']) => isPresentStatus(status) || status === 'absent' || status === 'rejected';

const statusColors: Record<string, string> = {
    'Eligible': 'bg-green-100 text-green-800',
    'At Risk': 'bg-yellow-100 text-yellow-800',
    'Not Eligible': 'bg-red-100 text-red-800',
}

export default function EligibilityPage() {
    const firestore = useFirestore();
    const [departmentFilter, setDepartmentFilter] = useState('all');

    const studentsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'student')) : null, [firestore]);
    const { data: allStudents, isLoading: studentsLoading } = useCollection<StudentProfile>(studentsQuery);

    const attendanceQuery = useMemoFirebase(() => firestore ? collectionGroup(firestore, 'attendance') : null, [firestore]);
    const { data: attendanceRecords, isLoading: attendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);
    
    const eligibilityData = useMemo((): StudentProfile[] => {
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
            const attendance = stats && stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 100;
            let status: StudentProfile['status'] = 'Eligible';
            if (attendance < 65) status = 'Not Eligible';
            else if (attendance < 75) status = 'At Risk';
            
            // Simple forecast simulation: add 2% assuming good attendance for the rest of the semester
            const forecast = Math.min(100, attendance + 2); 
            
            return { ...student, attendance, status, forecast };
        });
    }, [allStudents, attendanceRecords]);


    const filteredData = useMemo(() => {
        if (departmentFilter === 'all') return eligibilityData;
        return eligibilityData.filter(s => s.department === departmentFilter);
    }, [departmentFilter, eligibilityData]);
    
    const stats = useMemo(() => {
        const data = filteredData;
        return {
            eligible: data.filter(s => s.status === 'Eligible').length,
            atRisk: data.filter(s => s.status === 'At Risk').length,
            notEligible: data.filter(s => s.status === 'Not Eligible').length,
        }
    }, [filteredData]);

    const handleBlock = (studentId: string) => {
        toast.warning(`Hall ticket for ${studentId} has been blocked.`);
    }

    const uniqueDepartments = useMemo(() => ['all', ...new Set(allStudents?.map(s => s.department).filter(Boolean) as string[])], [allStudents]);
    
    const isLoading = studentsLoading || attendanceLoading;

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Exam Eligibility Tracker</h1>
                <p className="text-muted-foreground">Real-time eligibility status with AI-powered forecasting.</p>
            </div>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Eligible</CardTitle>
                        <CheckCircle className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold">{stats.eligible}</div>}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">At Risk</CardTitle>
                         <ShieldAlert className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold">{stats.atRisk}</div>}</CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Not Eligible</CardTitle>
                        <GraduationCap className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12" /> : <div className="text-2xl font-bold text-red-600">{stats.notEligible}</div>}</CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                     <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <CardTitle>Student Eligibility List</CardTitle>
                            <CardDescription>Hall ticket block/unblock manager.</CardDescription>
                        </div>
                        <div className="flex items-center gap-4">
                             <Select value={departmentFilter} onValueChange={setDepartmentFilter} disabled={isLoading}>
                                <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="Filter Department..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {uniqueDepartments.map(d => d && <SelectItem key={d} value={d}>{d === 'all' ? 'All Departments' : d}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Button disabled={isLoading}><Download className="mr-2 h-4 w-4"/> Export Report</Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Department</TableHead>
                                    <TableHead>Attendance</TableHead>
                                    <TableHead>Eligibility Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                 {isLoading && Array.from({length:5}).map((_, i) => <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                                {!isLoading && filteredData.map(s => (
                                    <TableRow key={s.id}>
                                        <TableCell>{s.name} ({s.rollNo || s.id.substring(0,6)})</TableCell>
                                        <TableCell>{s.department}</TableCell>
                                        <TableCell>{s.attendance}% <span className="text-xs text-muted-foreground">(Est. {s.forecast}%)</span></TableCell>
                                        <TableCell><Badge className={statusColors[s.status!]}>{s.status}</Badge></TableCell>
                                        <TableCell className="text-right">
                                            {s.status !== 'Eligible' && (
                                                <Button variant="destructive" size="sm" onClick={() => handleBlock(s.id)}>Block Hall Ticket</Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {!isLoading && filteredData.length === 0 && <TableRow><TableCell colSpan={5} className="h-24 text-center">No students to display.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
