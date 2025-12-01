
'use client';
import { useMemo, useState } from 'react';
import { useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, doc, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, CheckCircle2, XCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import BottomNavigation from '@/components/BottomNavigation';

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
}

interface ClassSession {
    id: string;
    subject: string;
    courseCode: string;
    facultyName: string;
    issuedAt: { toDate: () => Date; };
}

interface PublicProfile {
    id: string;
    name: string;
}

const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';

function SessionAnalyticsSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col animate-pulse">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 pb-20">
                <div className="flex items-center justify-between">
                    <Skeleton className="h-9 w-40" />
                    <Skeleton className="h-9 w-32" />
                </div>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-48" />
                        <Skeleton className="h-5 w-64 mt-2" />
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <Card><CardHeader><Skeleton className="h-6 w-20" /></CardHeader><CardContent><Skeleton className="h-8 w-12" /></CardContent></Card>
                            <Card><CardHeader><Skeleton className="h-6 w-20" /></CardHeader><CardContent><Skeleton className="h-8 w-12" /></CardContent></Card>
                            <Card><CardHeader><Skeleton className="h-6 w-20" /></CardHeader><CardContent><Skeleton className="h-8 w-12" /></CardContent></Card>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-40" />
                        <Skeleton className="h-5 w-56 mt-2" />
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </CardContent>
                </Card>
            </main>
            <BottomNavigation />
        </div>
    );
}


function SessionAnalyticsPage({ params }: { params: { sessionId: string } }) {
    const router = useRouter();
    const firestore = useFirestore();
    const sessionId = params.sessionId;

    const sessionDocRef = useMemoFirebase(() => {
        if (!firestore || !sessionId) return null;
        return doc(firestore, 'sessions', sessionId);
    }, [firestore, sessionId]);
    const { data: session, isLoading: isSessionLoading } = useDoc<ClassSession>(sessionDocRef);

    const attendanceQuery = useMemoFirebase(() => {
        if (!firestore || !sessionId) return null;
        return query(collection(firestore, `sessions/${sessionId}/attendance`));
    }, [firestore, sessionId]);
    const { data: attendanceRecords, isLoading: isAttendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);

    const studentIdsFromAttendance = useMemo(() => {
        if (!attendanceRecords || attendanceRecords.length === 0) return [];
        return [...new Set(attendanceRecords.map(r => r.studentId))];
    }, [attendanceRecords]);
    
    // OPTIMIZED: Fetch only the profiles for students who attended this session.
    const studentProfilesQuery = useMemoFirebase(() => {
        if (!firestore || studentIdsFromAttendance.length === 0) return null;
        // Firestore 'in' queries are limited to 30 items per query.
        // For this app's scale, we assume rosters are smaller than this.
        return query(collection(firestore, 'public_profiles'), where('__name__', 'in', studentIdsFromAttendance.slice(0, 30)));
    }, [firestore, studentIdsFromAttendance]);
    const { data: studentProfiles, isLoading: areProfilesLoading } = useCollection<PublicProfile>(studentProfilesQuery);


    const isLoading = isSessionLoading || isAttendanceLoading || areProfilesLoading;

    const summaryStats = useMemo(() => {
        if (!attendanceRecords) return { present: 0, absent: 0, total: 0 };
        const countableRecords = attendanceRecords.filter(r => r.status === 'accepted' || r.status === 'rejected' || r.status === 'present' || r.status === 'absent');
        const present = countableRecords.filter(r => isPresentStatus(r.status)).length;
        const total = countableRecords.length;
        const absent = total - present;
        return { present, absent, total };
    }, [attendanceRecords]);

    const studentMap = useMemo(() => {
        if (!studentProfiles) return new Map();
        return new Map(studentProfiles.map(u => [u.id, u.name]));
    }, [studentProfiles]);

    const combinedRoster = useMemo(() => {
        if (!attendanceRecords) return [];
        return attendanceRecords.map(record => ({
            ...record,
            studentName: studentMap.get(record.studentId) || 'Unknown Student',
        })).sort((a, b) => a.studentName.localeCompare(b.studentName));
    }, [attendanceRecords, studentMap]);


    const escapeCsvCell = (cell: any) => {
        const strCell = String(cell ?? '');
        if (/[",\n]/.test(strCell)) {
            return `"${strCell.replace(/"/g, '""')}"`;
        }
        return strCell;
    };
    
    const exportToCsv = () => {
        if (isLoading || !session || !combinedRoster) {
            toast.error("Data not loaded yet.");
            return;
        }
        
        const headers = ["Student Name", "Student ID", "Status"];
        let csvContent = headers.map(escapeCsvCell).join(',') + '\r\n';

        combinedRoster.forEach(record => {
            const status = isPresentStatus(record.status) ? 'Present' : 'Absent';
            const row = [record.studentName, record.studentId, status].map(escapeCsvCell).join(',');
            csvContent += row + "\r\n";
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `session_${session.subject}_${sessionId.substring(0,8)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Session data has been exported.");
    };

    if (isLoading) {
        return <SessionAnalyticsSkeleton />;
    }

    if (!session && !isLoading) {
         return (
            <div className="flex min-h-screen flex-col items-center justify-center p-4">
                <Card className="w-full max-w-md text-center p-6 animate-fadeIn">
                    <CardHeader>
                        <CardTitle>Session Not Found</CardTitle>
                        <CardDescription className="mt-2">The analytics for this session could not be found. It may have been deleted.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={() => router.push('/faculty/analytics')} className="mt-4">
                            Back to Analytics
                        </Button>
                    </CardContent>
                </Card>
            </div>
       )
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 pb-20 animate-fadeIn">
                 <div className="flex items-center justify-between">
                    <Button variant="outline" size="sm" onClick={() => router.push('/faculty/analytics')} className="w-fit">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to All Analytics
                    </Button>
                    <Button onClick={exportToCsv} size="sm" disabled={isLoading}>
                        <Download className="mr-2 h-4 w-4" />
                        Export to CSV
                    </Button>
                </div>
                
                 <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                    <CardHeader>
                        <CardTitle>Session Summary</CardTitle>
                        <CardDescription>
                             Detailed report for {session.subject} ({session.courseCode}) on {session.issuedAt.toDate().toLocaleString()}.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="grid gap-4 sm:grid-cols-3">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Present</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{summaryStats.present}</div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Absent</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{summaryStats.absent}</div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Total</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{summaryStats.total}</div>
                                </CardContent>
                            </Card>
                        </div>
                    </CardContent>
                </Card>

                 <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                        <CardHeader>
                            <CardTitle>Detailed Roster</CardTitle>
                            <CardDescription>Status of each student for this session.</CardDescription>
                        </CardHeader>
                         <CardContent className="max-h-[500px] overflow-y-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Student Name</TableHead>
                                        <TableHead className="text-right">Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(isAttendanceLoading || areProfilesLoading) && Array.from({length: 5}).map((_, i) => <TableRow key={i}><TableCell colSpan={2}><Skeleton className="h-8 w-full" /></TableCell></TableRow>)}
                                    {!isLoading && combinedRoster.map(record => (
                                        <TableRow key={record.id}>
                                            <TableCell>{record.studentName}</TableCell>
                                            <TableCell className="text-right">
                                                {isPresentStatus(record.status) ? 
                                                    <span className="flex items-center justify-end gap-2 text-green-600"><CheckCircle2 className="h-4 w-4" /> Present</span> :
                                                    <span className="flex items-center justify-end gap-2 text-red-600"><XCircle className="h-4 w-4" /> Absent</span>
                                                }
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {!isLoading && combinedRoster.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={2} className="text-center text-muted-foreground h-24">No attendance records found for this session.</TableCell>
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

export default SessionAnalyticsPage;
