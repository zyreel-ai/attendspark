
'use client';

import { useState, useMemo, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useFirestore, useCollection, useDoc, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, getFunctions, httpsCallable } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Search } from 'lucide-react';
import { toast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { doc } from 'firebase/firestore';


interface User {
  id: string;
  name: string;
  role: 'student' | 'faculty' | 'admin';
  department: string;
  year: string;
  section: string;
}

interface ClassDetails {
    id: string;
    department?: string;
    year?: string;
    section?: string;
    subject?: string;
    courseCode?: string;
}

type AttendanceStatus = 'present' | 'absent';

function ManualAttendanceContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const firestore = useFirestore();
    const { user } = useUser();
    const functions = getFunctions();
    
    const classId = searchParams.get('classId');

    const [studentRecords, setStudentRecords] = useState<Record<string, AttendanceStatus>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [reason, setReason] = useState('');

    const classDocRef = useMemoFirebase(() => firestore && classId ? doc(firestore, 'timetable', classId) : null, [firestore, classId]);
    const { data: classDetails, isLoading: isClassLoading } = useDoc<ClassDetails>(classDocRef);

    const studentRosterQuery = useMemoFirebase(() => {
        if (!firestore || !classDetails || !classDetails.department || !classDetails.year || !classDetails.section) return null;
        return query(
            collection(firestore, 'public_profiles'), 
            where('role', '==', 'student'),
            where('department', '==', classDetails.department),
            where('year', '==', classDetails.year),
            where('section', '==', classDetails.section)
        );
    }, [firestore, classDetails]);
    const { data: studentRoster, isLoading: isRosterLoading } = useCollection<User>(studentRosterQuery);

    const filteredStudentRoster = useMemo(() => {
        if (!studentRoster) return [];
        if (!searchTerm) return studentRoster;
        return studentRoster.filter(student => 
            student.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [studentRoster, searchTerm]);

    useEffect(() => {
        if (!classId) {
            toast.error("No class selected. Redirecting to dashboard.");
            router.push('/faculty/dashboard');
        }
    }, [classId, router]);

    const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
        setStudentRecords(prev => ({ ...prev, [studentId]: status }));
    };

    const handleSubmit = async () => {
        if (!user || !classDetails || !firestore || !studentRoster) {
            toast.error("Missing required information to submit attendance.");
            return;
        }

        if (Object.keys(studentRecords).length === 0) {
            toast.error("Please mark at least one student's attendance.");
            return;
        }

        if (!reason) {
            toast.error("Please provide a reason for this manual entry.");
            return;
        }

        setIsSubmitting(true);
        toast.info("Submitting attendance records via Cloud Function...");

        const manualMark = httpsCallable(functions, 'manualMark');
        
        // Prepare a list of all students and their statuses
        const attendanceList = studentRoster.map(student => ({
            studentId: student.id,
            status: studentRecords[student.id] || 'absent' // Default to absent if not marked
        }));

        try {
            await manualMark({
                classId: classDetails.id, // Pass classId for server to fetch details
                attendanceData: attendanceList,
                reason: `Manual Entry: ${reason}`,
            });
            
            toast.success("Attendance has been successfully submitted.");
            router.push('/faculty/dashboard');

        } catch (e: any) {
            console.error("Error submitting manual attendance:", e);
            toast.error("Submission failed.", {
                description: e.message || "An error occurred on the server."
            });
            setIsSubmitting(false);
        }
    };
    
    const isLoading = isClassLoading || isRosterLoading;

    if (!classId || (!classDetails && isLoading)) {
        return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>;
    }

    return (
        <div className="container mx-auto p-4 animate-fadeIn pb-20">
            <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/faculty/dashboard')}
                className="mb-4"
            >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
            </Button>
            <Card className="animate-slideUpAndFade">
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <CardTitle>Manual Attendance Entry</CardTitle>
                            <CardDescription>Mark attendance for {classDetails?.subject} ({classDetails?.courseCode}). Unmarked students will be counted as absent.</CardDescription>
                        </div>
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input 
                                type="search"
                                placeholder="Search students..."
                                className="pl-8 sm:w-[200px] md:w-[250px]"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student Name</TableHead>
                                <TableHead className="w-[200px] text-right">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading && Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-6 w-32" /></TableCell>
                                    <TableCell className="text-right"><Skeleton className="h-10 w-[180px] float-right" /></TableCell>
                                </TableRow>
                            ))}
                            {!isLoading && filteredStudentRoster.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={2} className="text-center text-muted-foreground h-24">
                                        {studentRoster && studentRoster.length > 0 ? `No students found matching "${searchTerm}".` : 'No students found for this class.'}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredStudentRoster.map(student => (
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
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                    </div>
                     <div className="space-y-2 mt-6">
                        <Label htmlFor="reason">Reason for Manual Entry</Label>
                        <Textarea 
                            id="reason"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g., Technical issue with QR scanner, student forgot phone, etc."
                            disabled={isSubmitting}
                        />
                    </div>
                </CardContent>
            </Card>
            <div className="mt-6 flex justify-end">
                <Button onClick={handleSubmit} disabled={isSubmitting || isLoading || !studentRoster || studentRoster.length === 0}>
                    {isSubmitting ? 'Submitting...' : 'Submit Attendance'}
                </Button>
            </div>
        </div>
    );
}


export default function ManualAttendancePage() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>}>
            <ManualAttendanceContent />
        </Suspense>
    )
}

    