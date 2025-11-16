'use client';
import { useMemo, useState, useEffect } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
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
    status: 'present' | 'absent';
    classSession: {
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
}

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
}

interface ClassSession {
    id: string;
    sessionId: string;
    classId: string;
    subject: string;
    courseCode: string;
    facultyId: string;
    facultyName: string;
    generationTimestamp: string;
}


export default function AnalyticsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const [isClient, setIsClient] = useState(false);
    const [classSessions, setClassSessions] = useState<Map<string, ClassSession>>(new Map());

    useEffect(() => {
        setIsClient(true);
        const fetchSessions = async () => {
            if (!firestore) return;
            const sessionsSnapshot = await getDocs(collection(firestore, 'classSessions'));
            const sessionsMap = new Map<string, ClassSession>();
            sessionsSnapshot.forEach(doc => {
                sessionsMap.set(doc.id, { id: doc.id, ...doc.data() } as ClassSession);
            });
            setClassSessions(sessionsMap);
        };
        fetchSessions();
    }, [firestore]);

    const attendanceQuery = useMemo(() => firestore ? collection(firestore, 'attendance') : null, [firestore]);
    const usersQuery = useMemo(() => firestore ? collection(firestore, 'users') : null, [firestore]);
    const classesQuery = useMemo(() => firestore ? collection(firestore, 'classes') : null, [firestore]);

    const { data: attendanceRecords, isLoading: isAttendanceLoading } = useCollection<Omit<AttendanceRecord, 'classSession'>>(attendanceQuery);
    const { data: users, isLoading: isUsersLoading } = useCollection<User>(usersQuery);
    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    const isLoading = isAttendanceLoading || isUsersLoading || isClassesLoading || classSessions.size === 0;
    
    const enrichedAttendanceRecords: AttendanceRecord[] | null = useMemo(() => {
        if (!attendanceRecords || classSessions.size === 0) return null;
        return attendanceRecords.map(record => ({
            ...record,
            classSession: classSessions.get(record.sessionId) as ClassSession,
        }));
    }, [attendanceRecords, classSessions]);


    const overallStats = useMemo(() => {
        if (!enrichedAttendanceRecords) return { present: 0, absent: 0, percentage: 0, total: 0 };
        const present = enrichedAttendanceRecords.filter(r => r.status === 'present').length;
        const absent = enrichedAttendanceRecords.filter(r => r.status === 'absent').length;
        const totalRecords = present + absent;
        const percentage = totalRecords > 0 ? Math.round((present / totalRecords) * 100) : 0;
        return { present, absent, percentage, total: totalRecords };
    }, [enrichedAttendanceRecords]);

    const statsByClass = useMemo(() => {
        if (!enrichedAttendanceRecords) return [];
        const classStats: Record<string, { present: number; total: number; subject: string; courseCode: string; facultyName: string }> = {};

        enrichedAttendanceRecords.forEach(record => {
            if (!record.classSession || (record.status !== 'present' && record.status !== 'absent')) return;

            const { classId, subject, courseCode, facultyName } = record.classSession;
            if (!classStats[classId]) {
                classStats[classId] = { present: 0, total: 0, subject, courseCode, facultyName };
            }
            classStats[classId].total++;
            if (record.status === 'present') {
                classStats[classId].present++;
            }
        });

        return Object.entries(classStats).map(([id, stats]) => ({
            id,
            ...stats,
            percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
        }));
    }, [enrichedAttendanceRecords]);
    
    const statsByFaculty = useMemo(() => {
        if (!enrichedAttendanceRecords) return [];
        const facultyStats: Record<string, { present: number; total: number; name: string }> = {};

        enrichedAttendanceRecords.forEach(record => {
            if (!record.classSession || (record.status !== 'present' && record.status !== 'absent')) return;
            const { facultyId, facultyName } = record.classSession;
            if (!facultyStats[facultyId]) {
                facultyStats[facultyId] = { present: 0, total: 0, name: facultyName };
            }

            facultyStats[facultyId].total++;
            if (record.status === 'present') {
                facultyStats[facultyId].present++;
            }
        });

        return Object.entries(facultyStats).map(([id, stats]) => ({
            id,
            ...stats,
            percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
        }));
    }, [enrichedAttendanceRecords]);

    const statsByStudent = useMemo(() => {
        if (!enrichedAttendanceRecords || !users) return [];
        const students = users.filter(u => u.role === 'student');
        return students.map(s => {
            const recordsForStudent = enrichedAttendanceRecords.filter(r => r.studentId === s.id);
            const present = recordsForStudent.filter(r => r.status === 'present').length;
            const considered = recordsForStudent.filter(r => r.status === 'present' || r.status === 'absent');
            const percentage = considered.length > 0 ? Math.round((present / considered.length) * 100) : 0;
            return { ...s, present, total: considered.length, percentage };
        });
    }, [enrichedAttendanceRecords, users]);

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
        if (!enrichedAttendanceRecords || !users) {
            toast.error("Data not loaded yet.");
            return;
        }

        const studentMap = new Map(users.filter(u => u.role === 'student').map(u => [u.id, u.name]));
        
        const headers = ["Date", "Student Name", "Class", "Course Code", "Status", "Faculty"];
        let csvContent = headers.map(escapeCsvCell).join(',') + '\r\n';

        enrichedAttendanceRecords.forEach(record => {
            const studentName = studentMap.get(record.studentId) || 'Unknown Student';
            
            const recordDateStr = record.classSession?.generationTimestamp
                ? new Date(record.classSession.generationTimestamp).toLocaleDateString()
                : 'N/A';
            
            const subject = record.classSession?.subject || 'N/A';
            const courseCode = record.classSession?.courseCode || 'N/A';
            const facultyName = record.classSession?.facultyName || 'N/A';
            const status = record.status || 'N/A';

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
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
                 <div className="flex items-center justify-between">
                    <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard')} className="w-fit">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Dashboard
                    </Button>
                    <Button onClick={exportToCsv} size="sm" disabled={isLoading}>
                        Export All to CSV
                    </Button>
                </div>
                
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Attendance Records</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{overallStats.total}</div>}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Overall Present Rate</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{overallStats.percentage}%</div>}
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Classes</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{classes?.length || 0}</div>}
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{users?.filter(u => u.role === 'student').length || 0}</div>}
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                    <Card className="lg:col-span-2">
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
                     <Card className="lg:col-span-5">
                        <CardHeader>
                            <CardTitle>Detailed Breakdown</CardTitle>
                             <CardDescription>View attendance data by different categories.</CardDescription>
                        </CardHeader>
                         <CardContent className="max-h-[400px] overflow-y-auto">
                             <Tabs defaultValue="class">
                                <TabsList className="grid w-full grid-cols-3">
                                    <TabsTrigger value="class">By Class</TabsTrigger>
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
