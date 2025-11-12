'use client';
import { useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const COLORS = ['#4CAF50', '#F44336'];

interface AttendanceRecord {
    id: string;
    studentId: string;
    sessionId: string;
    status: 'present' | 'absent';
    classSession?: {
        subject: string;
        courseCode: string;
        facultyId: string;
        facultyName: string;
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

export default function AnalyticsPage() {
    const router = useRouter();
    const firestore = useFirestore();

    const attendanceQuery = useMemo(() => firestore ? collection(firestore, 'attendance') : null, [firestore]);
    const usersQuery = useMemo(() => firestore ? collection(firestore, 'users') : null, [firestore]);
    const classesQuery = useMemo(() => firestore ? collection(firestore, 'classes') : null, [firestore]);

    const { data: attendanceRecords, isLoading: isAttendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);
    const { data: users, isLoading: isUsersLoading } = useCollection<User>(usersQuery);
    const { data: classes, isLoading: isClassesLoading } = useCollection<Class>(classesQuery);

    const isLoading = isAttendanceLoading || isUsersLoading || isClassesLoading;

    const overallStats = useMemo(() => {
        if (!attendanceRecords) return { present: 0, absent: 0, percentage: 0, total: 0 };
        const present = attendanceRecords.filter(r => r.status === 'present').length;
        const total = attendanceRecords.length;
        const absent = total - present;
        const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
        return { present, absent, percentage, total };
    }, [attendanceRecords]);

    const statsByClass = useMemo(() => {
        if (!attendanceRecords || !classes) return [];
        return classes.map(c => {
            const recordsForClass = attendanceRecords.filter(r => r.classSession?.courseCode === c.courseCode);
            const present = recordsForClass.filter(r => r.status === 'present').length;
            const total = recordsForClass.length;
            const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
            return { ...c, present, total, percentage };
        });
    }, [attendanceRecords, classes]);
    
    const statsByFaculty = useMemo(() => {
        if (!attendanceRecords || !users) return [];
        const faculty = users.filter(u => u.role === 'faculty');
        return faculty.map(f => {
            const recordsForFaculty = attendanceRecords.filter(r => r.classSession?.facultyId === f.id);
            const present = recordsForFaculty.filter(r => r.status === 'present').length;
            const total = recordsForFaculty.length;
            const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
            return { ...f, present, total, percentage };
        });
    }, [attendanceRecords, users]);

    const statsByStudent = useMemo(() => {
        if (!attendanceRecords || !users) return [];
        const students = users.filter(u => u.role === 'student');
        return students.map(s => {
            const recordsForStudent = attendanceRecords.filter(r => r.studentId === s.id);
            const present = recordsForStudent.filter(r => r.status === 'present').length;
            const total = recordsForStudent.length;
            const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
            return { ...s, present, total, percentage };
        });
    }, [attendanceRecords, users]);

    const chartData = [
        { name: 'Present', value: overallStats.present },
        { name: 'Absent', value: overallStats.absent },
    ];

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
                 <Button variant="outline" size="sm" onClick={() => router.push('/admin/dashboard')} className="w-fit">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Campus-Wide Attendance</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? <Skeleton className="h-48 w-full" /> : (
                                 <div className="h-48 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={chartData} cx="50%" cy="50%" outerRadius={80} dataKey="value">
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
                         <CardContent>
                             <Tabs defaultValue="class">
                                <TabsList className="grid w-full grid-cols-3">
                                    <TabsTrigger value="class">By Class</TabsTrigger>
                                    <TabsTrigger value="faculty">By Faculty</TabsTrigger>
                                    <TabsTrigger value="student">By Student</TabsTrigger>
                                </TabsList>
                                <div className="mt-4 max-h-[400px] overflow-y-auto">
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
