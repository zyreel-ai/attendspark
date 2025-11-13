'use client';

import { useState, useMemo, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFirestore, useUser, useCollection } from '@/firebase';
import { collection, query, where, writeBatch, serverTimestamp, doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

interface User {
  id: string;
  name: string;
  role: 'student' | 'faculty' | 'admin';
}

type AttendanceStatus = 'present' | 'absent' | 'excused';

function ManualAttendance() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const firestore = useFirestore();
    const { user } = useUser();
    
    const classId = searchParams.get('classId');
    const subject = searchParams.get('subject');
    const courseCode = searchParams.get('courseCode');

    const [studentRecords, setStudentRecords] = useState<Record<string, AttendanceStatus>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const usersQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), where('role', '==', 'student'));
    }, [firestore]);
    const { data: studentRoster, isLoading: isRosterLoading } = useCollection<User>(usersQuery);

    useEffect(() => {
        if (!classId || !subject || !courseCode) {
            toast.error("No class selected. Redirecting to dashboard.");
            router.push('/faculty/dashboard');
        }
    }, [classId, subject, courseCode, router]);

    const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
        setStudentRecords(prev => ({ ...prev, [studentId]: status }));
    };

    const handleSubmit = async () => {
        if (!user || !classId || !subject || !courseCode || !firestore || !studentRoster) {
            toast.error("Missing required information to submit attendance.");
            return;
        }
        
        if (Object.keys(studentRecords).length !== studentRoster.length) {
            toast.error("Please mark attendance for all students before submitting.");
            return;
        }

        setIsSubmitting(true);
        toast.info("Submitting attendance records...");

        const batch = writeBatch(firestore);
        
        // 1. Create a class session for this manual submission
        const sessionDocRef = doc(collection(firestore, 'classSessions'));
        const newSessionId = sessionDocRef.id;
        const now = new Date();

        const sessionData = {
            sessionId: newSessionId,
            facultyId: user.uid,
            facultyName: user.displayName || 'Faculty',
            classId: classId,
            subject: subject,
            courseCode: courseCode,
            generationTimestamp: now.toISOString(),
            expiryTimestamp: now.toISOString(), // Expires immediately as it's a manual entry
            createdAt: serverTimestamp(),
            type: 'manual', // Differentiate from QR code sessions
        };
        batch.set(sessionDocRef, sessionData);

        // 2. Create an attendance record for each student
        studentRoster.forEach(student => {
            const status = studentRecords[student.id];
            const recordRef = doc(collection(firestore, 'attendance'));
            batch.set(recordRef, {
                studentId: student.id,
                sessionId: newSessionId,
                classSession: sessionData, // Denormalize session data
                markedAt: serverTimestamp(),
                status: status,
                markedBy: user.uid, // Record who marked it
            });
        });

        try {
            await batch.commit();
            toast.success("Attendance has been successfully submitted.");
            router.push('/faculty/dashboard');
        } catch (e) {
            console.error("Error submitting attendance:", e);
            toast.error("Failed to submit attendance. Please try again.");
            setIsSubmitting(false);
        }
    };

    if (isRosterLoading || !studentRoster) {
        return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>;
    }

    return (
        <div className="container mx-auto p-4 animate-fadeIn">
            <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/faculty/timetable')}
                className="mb-4"
            >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Timetable
            </Button>
            <Card>
                <CardHeader>
                    <CardTitle>Manual Attendance</CardTitle>
                    <CardDescription>Mark attendance for {subject} ({courseCode}).</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student Name</TableHead>
                                <TableHead className="w-[200px] text-right">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isRosterLoading && Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-6 w-32" /></TableCell>
                                    <TableCell className="text-right"><Skeleton className="h-10 w-[180px] float-right" /></TableCell>
                                </TableRow>
                            ))}
                            {studentRoster.map(student => (
                                <TableRow key={student.id}>
                                    <TableCell className="font-medium">{student.name}</TableCell>
                                    <TableCell className="text-right">
                                        <Select 
                                            onValueChange={(value) => handleStatusChange(student.id, value as AttendanceStatus)}
                                            value={studentRecords[student.id]}
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger className="w-[180px] float-right">
                                                <SelectValue placeholder="Select Status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="present">Present</SelectItem>
                                                <SelectItem value="absent">Absent</SelectItem>
                                                <SelectItem value="excused">Excused</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            <div className="mt-6 flex justify-end">
                <Button onClick={handleSubmit} disabled={isSubmitting || Object.keys(studentRecords).length < studentRoster.length}>
                    {isSubmitting ? 'Submitting...' : 'Submit All Records'}
                </Button>
            </div>
        </div>
    );
}


export default function ManualAttendancePage() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>}>
            <ManualAttendance />
        </Suspense>
    )
}
