'use client';
import { useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useFirestore, useDoc, useCollection } from '@/firebase';
import { collection, doc, query, where } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface ClassSession {
    id: string;
    subject: string;
    courseCode: string;
    createdAt: { toDate: () => Date };
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent';
}

interface User {
    id: string;
    name: string;
}

export default function SessionReportPage() {
    const router = useRouter();
    const params = useParams();
    const firestore = useFirestore();
    const sessionId = params.sessionId as string;

    const sessionDocRef = useMemo(() => {
        if (!firestore || !sessionId) return null;
        return doc(firestore, 'classSessions', sessionId);
    }, [firestore, sessionId]);
    const { data: session, isLoading: isSessionLoading } = useDoc<ClassSession>(sessionDocRef);

    const attendanceQuery = useMemo(() => {
        if (!firestore || !sessionId) return null;
        return query(collection(firestore, 'attendance'), where('sessionId', '==', sessionId));
    }, [firestore, sessionId]);
    const { data: attendanceRecords, isLoading: isAttendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);

    // In a real app, students would be filtered by class enrollment
    const studentRosterQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), where('role', '==', 'student'));
    }, [firestore]);
    const { data: studentRoster, isLoading: isRosterLoading } = useCollection<User>(studentRosterQuery);

    const reportData = useMemo(() => {
        if (!studentRoster || !attendanceRecords) return [];
        const attendanceMap = new Map(attendanceRecords.map(r => [r.studentId, r.status]));
        return studentRoster.map(student => ({
            ...student,
            status: attendanceMap.get(student.id) || 'absent',
        }));
    }, [studentRoster, attendanceRecords]);

    const isLoading = isSessionLoading || isAttendanceLoading || isRosterLoading;

    if (isLoading) {
        return <div className="p-8"><Skeleton className="h-96 w-full" /></div>;
    }

    if (!session && !isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen p-4">
                <p>Session report not found.</p>
                <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
            </div>
        );
    }
    
    const presentCount = reportData.filter(r => r.status === 'present').length;
    const totalCount = studentRoster?.length || 0;

    return (
        <div className="container mx-auto p-4 animate-fadeIn">
            <Button variant="outline" size="sm" onClick={() => router.back()} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to History
            </Button>
            <Card>
                <CardHeader>
                    <CardTitle>Attendance Report: {session?.subject}</CardTitle>
                    <CardDescription>
                        Session from {session?.createdAt?.toDate().toLocaleString()}
                        <br/>
                        {presentCount} of {totalCount} students were present.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead className="text-right">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {reportData.map(student => (
                                <TableRow key={student.id}>
                                    <TableCell>{student.name}</TableCell>
                                    <TableCell className="text-right">
                                        <span className={`flex items-center justify-end gap-2 text-sm font-medium ${student.status === 'present' ? 'text-green-500' : 'text-red-500'}`}>
                                            {student.status === 'present' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                                            {student.status.toUpperCase()}
                                        </span>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
