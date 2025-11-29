
'use client';
import { useMemo, useState, useEffect } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';

const COLORS = ['#4CAF50', '#F44336']; // Green for present, Red for absent

interface AttendanceRecord {
    id: string;
    studentId: string;
    sessionId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
    classSession?: {
        classId: string;
        subject: string;
        courseCode: string;
        facultyId: string;
        facultyName: string;
        generationTimestamp: string;
    }
}

interface User {
    id: string;
    name: string;
    role: 'student' | 'faculty' | 'admin';
    department?: string; // Department for faculty
}

interface PublicProfile {
    id: string;
    name: string;
}

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
    department?: string;
}

export default function AnalyticsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const attendanceQuery = useMemoFirebase(() => firestore ? collection(firestore, 'attendance') : null, [firestore]);
    const usersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]);
    const publicProfilesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'public_profiles') : null, [firestore]);
    const classesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'timetable') : null, [firestore]);

    const { data: attendanceRecords, isLoading: isAttendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);
    const { data: users, isLoading: isUsersLoading } = useCollection<User>(usersQuery);
    const { data: publicProfiles, isLoading: areProfilesLoading } = useCollection<PublicProfile>(publicProfilesQuery);
    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    const isLoading = isAttendanceLoading || isUsersLoading || isClassesLoading || areProfilesLoading;

    // Create a comprehensive user map once
    const profileMap = useMemo(() => {
        if (!publicProfiles) return new Map();
        return new Map(publicProfiles.map(p => [p.id, p]));
    }, [publicProfiles]);
    
    const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';
    const isCountableStatus = (status: AttendanceRecord['status']) => isPresentStatus(status) || status === 'absent' || status === 'rejected';

    const overallStats = useMemo(() => {
        if (!attendanceRecords) return { present: 0, absent: 0, percentage: 0, total: 0 };
        const countableRecords = attendanceRecords.filter(r => isCountableStatus(r.status));
        const present = countableRecords.filter(r => isPresentStatus(r.status)).length;
        const total = countableRecords.length;
        const absent = total - present;
        const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
        return { present, absent, percentage, total: total };
    }, [attendanceRecords]);

    const statsByClass = useMemo(() => {
        if (!attendanceRecords || !classes) return [];
        const classStats: Record<string, { present: number; total: number; subject: string; courseCode: string; facultyName: string }> = {};
        const classInfoMap = new Map(classes.map(c => [c.id, c]));

        attendanceRecords.forEach(record => {
            if (!record.classSession || !isCountableStatus(record.status)) return;
            const { classId } = record.classSession;
            
            if (!classStats[classId]) {
                const classInfo = classInfoMap.get(classId);
                classStats[classId] = { 
                    present: 0, 
                    total: 0, 
                    subject: classInfo?.subject || record.classSession.subject, 
                    courseCode: classInfo?.courseCode || record.classSession.courseCode, 
                    facultyName: classInfo?.facultyName || record.classSession.facultyName 
                };
            }
            classStats[classId].total++;
            if (isPresentStatus(record.status)) {
                classStats[classId].present++;
            }
        });

        return Object.entries(classStats).map(([id, stats]) => ({
            id,
            ...stats,
            percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
        }));
    }, [attendanceRecords, classes]);
    
    const statsByDepartment = useMemo(() => {
        if (!attendanceRecords || !users || !classes) return [];
        const deptStats: Record<string, { present: number; total: number; name: string }> = {};
        const studentDeptMap = new Map(users.filter(u => u.role === 'student' && u.department).map(u => [u.id, u.department]));

        attendanceRecords.forEach(record => {
             if (!isCountableStatus(record.status)) return;
            
            const department = studentDeptMap.get(record.studentId);
            
            if (department) {
                if (!deptStats[department]) {
                    deptStats[department] = { present: 0, total: 0, name: department };
                }
                deptStats[department].total++;
                if (isPresentStatus(record.status)) {
                    deptStats[department].present++;
                }
            }
        });

        return Object.entries(deptStats).map(([id, stats]) => ({
            id,
            ...stats,
            percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
        }));
    }, [attendanceRecords, users, classes]);


    const statsByFaculty = useMemo(() => {
        if (!attendanceRecords || !publicProfiles) return [];
        const facultyStats: Record<string, { present: number; total: number; name: string }> = {};
        
        attendanceRecords.forEach(record => {
            if (!record.classSession || !isCountableStatus(record.status)) return;
            const { facultyId } = record.classSession;
            const facultyProfile = profileMap.get(facultyId);
            const facultyName = facultyProfile?.name || record.classSession.facultyName;

            if (!facultyStats[facultyId]) {
                facultyStats[facultyId] = { present: 0, total: 0, name: facultyName };
            }

            facultyStats[facultyId].total++;
            if (isPresentStatus(record.status)) {
                facultyStats[facultyId].present++;
            }
        });

        return Object.entries(facultyStats).map(([id, stats]) => ({
            id,
            ...stats,
            percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
        }));
    }, [attendanceRecords, publicProfiles, profileMap]);

    const statsByStudent = useMemo(() => {
        if (!attendanceRecords || !users) return [];
        const students = users.filter(u => u.role === 'student');
        return students.map(s => {
            const recordsForStudent = attendanceRecords.filter(r => r.studentId === s.id && isCountableStatus(r.status));
            const present = recordsForStudent.filter(r => isPresentStatus(r.status)).length;
            const total = recordsForStudent.length;
            const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
            return { ...s, present, total, percentage };
        });
    }, [attendanceRecords, users]);

    const chartData = [
        { name: 'Present', value: overallStats.present },
        { name: 'Absent', value: overallStats.absent },
    ].filter(d => d.value > 0);

    const escapeCsvCell = (cell: any) => {
        const strCell = String(cell ?? '');
        if (/[",\n]/.test(strCell)) {
            return `"${strCell.replace(/"/g, '""')}"`;
        }
        return strCell;
    };
    
    const exportToCsv = () => {
        if (!attendanceRecords || !publicProfiles) {
            toast.error("Data not loaded yet.");
            return;
        }
        
        const headers = ["Date", "Student Name", "Class", "Course Code", "Status", "Faculty"];
        let csvContent = headers.map(escapeCsvCell).join(',') + '\r\n';

        attendanceRecords.forEach(record => {
            if (!isCountableStatus(record.status)) return;
            
            const student = profileMap.get(record.studentId);
            const studentName = student?.name || 'Unknown Student';
            
            const recordDateStr = record.classSession?.generationTimestamp
                ? new Date(record.classSession.generationTimestamp).toLocaleDateString()
                : 'N/A';
            
            const subject = record.classSession?.subject || 'N/A';
            const courseCode = record.classSession?.courseCode || 'N/A';
            const facultyName = record.classSession?.facultyName || 'N/A';
            const status = isPresentStatus(record.status) ? 'Present' : 'Absent';

            const row = [recordDateStr, studentName, subject, courseCode, status, facultyName].map(escapeCsvCell).join(',');
            csvContent += row + "\r\n";
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "attendance_export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Attendance data has been exported.");
    };

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                 <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Campus Analytics</h1>
                    <Button onClick={exportToCsv} size="sm" disabled={isLoading}>
                        <Download className="mr-2 h-4 w-4" />
                        Export All to CSV
                    </Button>
                </div>
                
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Attendance Records</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{overallStats.total}</div>}
                        </CardContent>
                    </Card>
                    <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Overall Present Rate</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{overallStats.percentage}%</div>}
                        </CardContent>
                    </Card>
                     <Card className="animate-slideUpAndFade" style={{animationDelay: '300ms'}}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Classes</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{classes?.length || 0}</div>}
                        </CardContent>
                    </Card>
                     <Card className="animate-slideUpAndFade" style={{animationDelay: '400ms'}}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{users?.filter(u => u.role === 'student').length || 0}</div>}
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                    <Card className="lg:col-span-2 animate-slideUpAndFade" style={{animationDelay: '500ms'}}>
                        <CardHeader>
                            <CardTitle>Campus-Wide Attendance</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading || !isClient ? <Skeleton className="h-48 w-full" /> : (
                                 <div className="h-48 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={chartData} cx="50%" cy="50%" outerRadius={60} dataKey="value">
                                                {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                            </Pie>
                                            <Tooltip />
                                            <Legend />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                             )}
                        </CardContent>
                    </Card>
                     <Card className="lg:col-span-5 animate-slideUpAndFade" style={{animationDelay: '600ms'}}>
                        <CardHeader>
                            <CardTitle>Detailed Breakdown</CardTitle>
                             <CardDescription>View attendance data by different categories.</CardDescription>
                        </CardHeader>
                         <CardContent className="max-h-[400px] overflow-y-auto">
                             <Tabs defaultValue="class">
                                <TabsList className="grid w-full grid-cols-4">
                                    <TabsTrigger value="class">By Class</TabsTrigger>
                                    <TabsTrigger value="department">By Department</TabsTrigger>
                                    <TabsTrigger value="faculty">By Faculty</TabsTrigger>
                                    <TabsTrigger value="student">By Student</TabsTrigger>
                                </TabsList>
                                <div className="mt-4">
                                <TabsContent value="class">
                                     <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Class</TableHead>
                                                <TableHead>Faculty</TableHead>
                                                <TableHead className="text-right">Attendance Rate</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {isLoading && Array.from({length: 5}).map((_, i) => <TableRow key={i}><TableCell colSpan={3}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                                            {statsByClass.map(c => (
                                                <TableRow key={c.id}>
                                                    <TableCell>{c.subject} ({c.courseCode})</TableCell>
                                                    <TableCell>{c.facultyName}</TableCell>
                                                    <TableCell className="text-right">{c.percentage}% ({c.present}/{c.total})</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TabsContent>
                                <TabsContent value="department">
                                     <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Department</TableHead>
                                                <TableHead className="text-right">Attendance Rate</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {isLoading && Array.from({length: 4}).map((_, i) => <TableRow key={i}><TableCell colSpan={2}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                                            {statsByDepartment.map(d => (
                                                <TableRow key={d.id}>
                                                    <TableCell>{d.name}</TableCell>
                                                    <TableCell className="text-right">{d.percentage}% ({d.present}/{d.total})</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TabsContent>
                                 <TabsContent value="faculty">
                                    <Table>
                                        <TableHeader><TableRow><TableHead>Faculty</TableHead><TableHead className="text-right">Attendance Rate</TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {isLoading && Array.from({length: 3}).map((_, i) => <TableRow key={i}><TableCell colSpan={2}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                                            {statsByFaculty.map(f => (
                                                <TableRow key={f.id}>
                                                    <TableCell>{f.name}</TableCell>
                                                    <TableCell className="text-right">{f.percentage}% ({f.present}/{f.total})</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TabsContent>
                                 <TabsContent value="student">
                                    <Table>
                                        <TableHeader><TableRow><TableHead>Student</TableHead><TableHead className="text-right">Attendance Rate</TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {isLoading && Array.from({length: 5}).map((_, i) => <TableRow key={i}><TableCell colSpan={2}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                                            {statsByStudent.map(s => (
                                                <TableRow key={s.id}>
                                                    <TableCell>{s.name}</TableCell>
                                                    <TableCell className="text-right">{s.percentage}% ({s.present}/{s.total})</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TabsContent>
                                </div>
                            </Tabs>
                         </CardContent>
                     </Card>
                </div>
            </main>
        </div>
    );
}
