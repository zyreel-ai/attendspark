
'use client';
import { useMemo, useState, useEffect } from 'react';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BarChart2, Download } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { toast } from 'sonner';
import BottomNavigation from '@/components/BottomNavigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const COLORS = ['#4CAF50', '#F44336']; // Green for present, Red for absent

interface AttendanceRecord {
    id: string;
    studentId: string;
    sessionId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
    facultyId: string;
    subject: string;
    courseCode: string;
    timestamp?: { toDate: () => Date };
}

interface ClassSession {
    id: string;
    subject: string;
    courseCode: string;
    issuedAt: {
        toDate: () => Date;
    }
}

interface PublicProfile {
    id: string;
    name: string;
    role: 'student' | 'faculty' | 'admin';
}

interface TimetableClass {
    id:string;
    subject: string;
    courseCode: string;
    facultyId: string;
}

export default function AnalyticsPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { user } = useUser();
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);
    
    // Fetch all sessions conducted by this faculty.
    const sessionsQuery = useMemoFirebase(() => {
        if (!firestore || !user?.uid) return null;
        return query(
            collection(firestore, 'sessions'), 
            where('facultyId', '==', user.uid),
            where('status', '==', 'ended'),
            orderBy('issuedAt', 'desc')
        );
    }, [firestore, user?.uid]);
    const { data: sessions, isLoading: isSessionsLoading } = useCollection<ClassSession>(sessionsQuery);

    // This is now the source of truth for attendance records.
    const [allAttendance, setAllAttendance] = useState<AttendanceRecord[]>([]);
    const [isAttendanceLoading, setIsAttendanceLoading] = useState(true);

    useEffect(() => {
        if (!firestore || !sessions) {
            if (sessions === null) {
                setIsAttendanceLoading(false);
            }
            return;
        };

        if (sessions.length === 0) {
            setAllAttendance([]);
            setIsAttendanceLoading(false);
            return;
        }

        setIsAttendanceLoading(true);
        const sessionIds = sessions.map(s => s.id);
        
        // Firestore 'in' query is limited to 30 items. We handle this by chunking.
        const fetchAttendanceInChunks = async () => {
            const allRecords: AttendanceRecord[] = [];
            for (let i = 0; i < sessionIds.length; i += 30) {
                const chunk = sessionIds.slice(i, i + 30);
                const q = query(collection(firestore, 'attendance'), where('sessionId', 'in', chunk));
                const snapshot = await getDocs(q);
                snapshot.forEach(doc => allRecords.push({ id: doc.id, ...doc.data() } as AttendanceRecord));
            }
            setAllAttendance(allRecords);
            setIsAttendanceLoading(false);
        };
        fetchAttendanceInChunks();

    }, [sessions, firestore]);
    
    const allStudentsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles'), where('role', '==', 'student')) : null, [firestore]);
    const { data: allStudents, isLoading: isStudentsLoading } = useCollection<PublicProfile>(allStudentsQuery);

    const userMap = useMemo(() => {
        if (!allStudents) return new Map();
        return new Map(allStudents.map(u => [u.id, u]));
    }, [allStudents]);
    
    const classesQuery = useMemoFirebase(() => {
        if (!firestore || !user?.uid) return null;
        return query(collection(firestore, 'timetable'), where('facultyId', '==', user.uid), where('archived', '!=', true));
    }, [firestore, user?.uid]);
    const { data: classes, isLoading: isClassesLoading } = useCollection<TimetableClass>(classesQuery);

    const isLoading = isAttendanceLoading || isStudentsLoading || isClassesLoading || isSessionsLoading;

    const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';
    const isCountableStatus = (status: AttendanceRecord['status']) => isPresentStatus(status) || status === 'absent' || status === 'rejected';

    const overallStats = useMemo(() => {
        if (!allAttendance) return { present: 0, absent: 0, percentage: 0, total: 0 };
        const countableRecords = allAttendance.filter(r => isCountableStatus(r.status));
        const present = countableRecords.filter(r => isPresentStatus(r.status)).length;
        const total = countableRecords.length;
        const absent = total - present;
        const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
        return { present, absent, percentage, total };
    }, [allAttendance]);

    const statsByClass = useMemo(() => {
        if (!allAttendance || !classes) return [];
        const classStats: Record<string, { present: number; total: number; subject: string; courseCode: string }> = {};

        allAttendance.forEach(record => {
            if (!isCountableStatus(record.status) || !record.courseCode) return;
            if (!classStats[record.courseCode]) {
                classStats[record.courseCode] = { present: 0, total: 0, subject: record.subject, courseCode: record.courseCode };
            }
            classStats[record.courseCode].total++;
            if (isPresentStatus(record.status)) {
                classStats[record.courseCode].present++;
            }
        });

        return Object.entries(classStats).map(([code, stats]) => ({
            id: code,
            ...stats,
            percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
        })).sort((a,b) => b.percentage - a.percentage);

    }, [allAttendance, classes]);
    
    const statsByStudent = useMemo(() => {
        if (!allAttendance || !userMap.size) return [];
        const studentStats: Record<string, { present: number; total: number; name: string, id: string }> = {};

        allAttendance.forEach(record => {
            if (!isCountableStatus(record.status)) return;
            
            const studentUser = userMap.get(record.studentId);
            if (studentUser) {
                if (!studentStats[record.studentId]) {
                    studentStats[record.studentId] = { id: record.studentId, name: studentUser.name, present: 0, total: 0 };
                }
                studentStats[record.studentId].total++;
                if (isPresentStatus(record.status)) {
                    studentStats[record.studentId].present++;
                }
            }
        });

        return Object.values(studentStats).map(stats => ({
            ...stats,
            percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
        })).sort((a, b) => a.name.localeCompare(b.name));
    }, [allAttendance, userMap]);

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
        if (!allAttendance || !userMap.size) {
            toast.error("Data not loaded yet.");
            return;
        }
        
        const headers = ["Date", "Student Name", "Class", "Course Code", "Status"];
        let csvContent = headers.map(escapeCsvCell).join(',') + '\r\n';

        allAttendance.forEach(record => {
            if (!isCountableStatus(record.status)) return;
            const studentUser = userMap.get(record.studentId);
            const studentName = studentUser?.name || 'Unknown Student';
            
            const recordDateStr = record.timestamp
                ? record.timestamp.toDate().toLocaleDateString()
                : 'N/A';
            
            const subject = record.subject || 'N/A';
            const courseCode = record.courseCode || 'N/A';
            const status = isPresentStatus(record.status) ? 'Present' : 'Absent';

            const row = [recordDateStr, studentName, subject, courseCode, status].map(escapeCsvCell).join(',');
            csvContent += row + "\r\n";
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `attendance_export_${user?.displayName || 'faculty'}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Your attendance data has been exported.");
    };

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 pb-20 animate-fadeIn">
                 <div className="flex items-center justify-between">
                 <Button variant="outline" size="sm" onClick={() => router.push('/faculty/dashboard')}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Dashboard
                </Button>
                    <Button onClick={exportToCsv} size="sm" disabled={isLoading}>
                        <Download className="mr-2 h-4 w-4" />
                        Export All to CSV
                    </Button>
                </div>
                
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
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
                            <CardTitle className="text-sm font-medium">My Classes</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading ? <Skeleton className="h-8 w-1/4" /> : <div className="text-2xl font-bold">{classes?.length || 0}</div>}
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Attendance Breakdown</CardTitle>
                        </CardHeader>
                        <CardContent>
                             {isLoading || !isClient ? <Skeleton className="h-[150px] w-full" /> : (
                                 <div className="h-[150px] w-full">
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
                             <CardDescription>View attendance data for your classes and students.</CardDescription>
                        </CardHeader>
                         <CardContent className="max-h-[400px] overflow-y-auto">
                             <Tabs defaultValue="class">
                                <TabsList className="grid w-full grid-cols-2">
                                    <TabsTrigger value="class">By Class</TabsTrigger>
                                    <TabsTrigger value="student">By Student</TabsTrigger>
                                </TabsList>
                                <div className="mt-4">
                                <TabsContent value="class">
                                     <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Class</TableHead>
                                                <TableHead className="text-right">Attendance Rate</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {isLoading && Array.from({length: 3}).map((_, i) => <TableRow key={i}><TableCell colSpan={2}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                                            {statsByClass.length > 0 ? statsByClass.map(c => (
                                                <TableRow key={c.id}>
                                                    <TableCell>{c.subject} ({c.courseCode})</TableCell>
                                                    <TableCell className="text-right">{c.percentage}% ({c.present}/{c.total})</TableCell>
                                                </TableRow>
                                            )) : !isLoading && <TableRow><TableCell colSpan={2} className="text-center h-24">No class data yet.</TableCell></TableRow>}
                                        </TableBody>
                                    </Table>
                                </TabsContent>
                                 <TabsContent value="student">
                                    <Table>
                                        <TableHeader><TableRow><TableHead>Student</TableHead><TableHead className="text-right">Attendance Rate</TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {isLoading && Array.from({length: 5}).map((_, i) => <TableRow key={i}><TableCell colSpan={2}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                                            {statsByStudent.length > 0 ? statsByStudent.map(s => (
                                                <TableRow key={s.id}>
                                                    <TableCell>{s.name}</TableCell>
                                                    <TableCell className="text-right">{s.percentage}% ({s.present}/{s.total})</TableCell>
                                                </TableRow>
                                            )) : !isLoading && <TableRow><TableCell colSpan={2} className="text-center h-24">No student data yet.</TableCell></TableRow>}
                                        </TableBody>
                                    </Table>
                                </TabsContent>
                                </div>
                            </Tabs>
                         </CardContent>
                     </Card>
                </div>
                 <Card>
                    <CardHeader>
                        <CardTitle>Recent Sessions</CardTitle>
                        <CardDescription>Review analytics for individual past sessions.</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Class</TableHead>
                                    <TableHead className="hidden sm:table-cell">Date</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                             <TableBody>
                                 {isSessionsLoading && Array.from({length: 3}).map((_, i) => <TableRow key={i}><TableCell colSpan={3}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                                 {sessions?.map(session => (
                                     <TableRow key={session.id}>
                                         <TableCell>
                                             <div className="font-medium">{session.subject}</div>
                                             <div className="text-sm text-muted-foreground sm:hidden">
                                                 {session.issuedAt?.toDate().toLocaleString()}
                                            </div>
                                         </TableCell>
                                         <TableCell className="hidden sm:table-cell">
                                             {session.issuedAt?.toDate().toLocaleString()}
                                         </TableCell>
                                         <TableCell className="text-right">
                                             <Link href={`/faculty/analytics/${session.id}`} passHref>
                                                 <Button variant="outline" size="sm">
                                                    <BarChart2 className="mr-2 h-4 w-4" />
                                                    View Details
                                                 </Button>
                                             </Link>
                                         </TableCell>
                                     </TableRow>
                                 ))}
                                 {!isSessionsLoading && sessions?.length === 0 && (
                                     <TableRow>
                                         <TableCell colSpan={3} className="text-center text-muted-foreground py-8">No recent sessions found.</TableCell>
                                     </TableRow>
                                 )}
                             </TableBody>
                         </Table>
                    </CardContent>
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}
