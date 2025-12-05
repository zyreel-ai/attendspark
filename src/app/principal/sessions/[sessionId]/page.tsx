
'use client';
import { useMemo, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc, onSnapshot } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle2, XCircle, UserCheck, UserX } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

interface PublicProfile {
    id: string;
    name: string;
    role: string;
    department?: string;
    year?: string;
    section?: string;
}

interface ClassSession {
    id: string;
    subject: string;
    courseCode: string;
    facultyName: string;
    issuedAt: { toDate: () => Date; };
    scheduleId: string;
    status: 'active' | 'ended';
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
}

interface TimetableClass {
    department?: string;
    year?: string;
    section?: string;
}

function AdminSessionDetailSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col animate-pulse">
            <main className="flex-1 p-4 md:p-8">
                <Skeleton className="h-9 w-40 mb-4" />
                <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-48" />
                        <Skeleton className="h-5 w-72 mt-2" />
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <Card><CardHeader><Skeleton className="h-6 w-20" /></CardHeader><CardContent><Skeleton className="h-8 w-12" /></CardContent></Card>
                            <Card><CardHeader><Skeleton className="h-6 w-20" /></CardHeader><CardContent><Skeleton className="h-8 w-12" /></CardContent></Card>
                            <Card><CardHeader><Skeleton className="h-6 w-24" /></CardHeader><CardContent><Skeleton className="h-8 w-12" /></CardContent></Card>
                        </div>
                    </CardContent>
                </Card>
                 <div className="grid md:grid-cols-2 gap-6 mt-6">
                    <Card><CardHeader><Skeleton className="h-8 w-40" /></CardHeader><CardContent className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></CardContent></Card>
                    <Card><CardHeader><Skeleton className="h-8 w-40" /></CardHeader><CardContent className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></CardContent></Card>
                </div>
            </main>
        </div>
    );
}

function AdminSessionDetailPage({ params }: { params: { sessionId: string } }) {
    const router = useRouter();
    const firestore = useFirestore();
    const sessionId = params.sessionId;

    const [presentStudentIds, setPresentStudentIds] = useState<Set<string>>(new Set());

    // Fetch session details IN REAL-TIME
    const sessionDocRef = useMemoFirebase(() => firestore ? doc(firestore, 'sessions', sessionId) : null, [firestore, sessionId]);
    const { data: session, isLoading: isSessionLoading } = useDoc<ClassSession>(sessionDocRef);
    
    // Effect to redirect if session ends
    useEffect(() => {
        if (session && session.status !== 'active') {
            toast.info("Session Ended", {
                description: `The session for ${session.subject} has ended and is no longer live.`,
            });
            router.replace('/principal/sessions');
        }
    }, [session, router]);
    
    // Fetch class details to get expected roster
    const classDocRef = useMemoFirebase(() => firestore && session?.scheduleId ? doc(firestore, 'timetable', session.scheduleId) : null, [firestore, session]);
    const { data: classDetails, isLoading: isClassLoading } = useDoc<TimetableClass>(classDocRef);
    
    // Fetch all students belonging to the class's department/year/section
    const studentRosterQuery = useMemoFirebase(() => {
        if (!firestore || !classDetails?.department || !classDetails.year || !classDetails.section) return null;
        return query(
            collection(firestore, 'public_profiles'),
            where('role', '==', 'student'),
            where('department', '==', classDetails.department),
            where('year', '==', classDetails.year),
            where('section', '==', classDetails.section)
        );
    }, [firestore, classDetails]);
    const { data: studentRoster, isLoading: isRosterLoading } = useCollection<PublicProfile>(studentRosterQuery);

    // Listen for real-time attendance records for this session
    useEffect(() => {
        if (!firestore || !sessionId) return;
        
        const attRef = collection(firestore, `sessions/${sessionId}/attendance`);
        const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';
        
        const unsubscribe = onSnapshot(attRef, (querySnapshot) => {
            const newPresentIds = new Set<string>();
            querySnapshot.forEach((doc) => {
                const record = doc.data() as AttendanceRecord;
                if (isPresentStatus(record.status)) {
                    newPresentIds.add(doc.id); // In this subcollection, studentId is the doc id
                }
            });
            setPresentStudentIds(newPresentIds);
        });

        return () => unsubscribe();
    }, [firestore, sessionId]);

    const isLoading = isSessionLoading || isClassLoading || isRosterLoading;
    
    const presentStudents = useMemo(() => {
        if (!studentRoster) return [];
        return studentRoster.filter(s => presentStudentIds.has(s.id));
    }, [studentRoster, presentStudentIds]);

    const absentStudents = useMemo(() => {
        if (!studentRoster) return [];
        return studentRoster.filter(s => !presentStudentIds.has(s.id));
    }, [studentRoster, presentStudentIds]);

    if (isLoading) {
        return <AdminSessionDetailSkeleton />;
    }

    if (!session && !isLoading) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center p-4">
                <Card className="w-full max-w-md text-center p-6 animate-fadeIn">
                    <CardHeader>
                        <CardTitle>Session Not Found</CardTitle>
                        <CardDescription>The session details could not be found.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={() => router.push('/principal/sessions')} className="w-full mt-4">
                            Back to Live Sessions
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    return (
        <div className="flex min-h-screen w-full flex-col">
            <main className="flex-1 p-4 md:p-8 animate-fadeIn">
                <Button variant="outline" size="sm" onClick={() => router.push('/principal/sessions')} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to All Sessions
                </Button>
                <Card className="animate-slideUpAndFade" style={{animationDelay: '100ms'}}>
                    <CardHeader>
                        <CardTitle>Live Session Details</CardTitle>
                        <CardDescription>
                             Real-time look-in for {session.subject} ({session.courseCode}) by {session.facultyName}.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Present</CardTitle>
                                    <UserCheck className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold text-green-600">{presentStudents.length}</div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Absent</CardTitle>
                                    <UserX className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                     <div className="text-2xl font-bold text-red-600">{absentStudents.length}</div>
                                </CardContent>
                            </Card>
                             <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Total Roster</CardTitle>
                                </CardHeader>
                                <CardContent>
                                     <div className="text-2xl font-bold">{studentRoster?.length ?? 0}</div>
                                </CardContent>
                            </Card>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid md:grid-cols-2 gap-6 mt-6">
                    <Card className="animate-slideUpAndFade" style={{animationDelay: '200ms'}}>
                        <CardHeader><CardTitle className="text-green-600">Present Students</CardTitle></CardHeader>
                        <CardContent className="max-h-[400px] overflow-y-auto">
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Student Name</TableHead>
                                        <TableHead className="text-right">Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {isRosterLoading ? (
                                        Array.from({length: 3}).map((_, i) => <TableRow key={i}><TableCell colSpan={2}><Skeleton className="h-6 w-full" /></TableCell></TableRow>)
                                    ) : presentStudents.length > 0 ? (
                                        presentStudents.map(student => (
                                            <TableRow key={student.id}>
                                                <TableCell>{student.name}</TableCell>
                                                <TableCell className="text-right"><CheckCircle2 className="h-5 w-5 text-green-500 inline" /></TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow><TableCell colSpan={2} className="text-center h-24">No students have checked in yet.</TableCell></TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                     <Card className="animate-slideUpAndFade" style={{animationDelay: '300ms'}}>
                        <CardHeader><CardTitle className="text-red-600">Absent Students</CardTitle></CardHeader>
                        <CardContent className="max-h-[400px] overflow-y-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Student Name</TableHead>
                                        <TableHead className="text-right">Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                     {isRosterLoading ? (
                                        Array.from({length: 5}).map((_, i) => <TableRow key={i}><TableCell colSpan={2}><Skeleton className="h-6 w-full" /></TableCell></TableRow>)
                                    ) : absentStudents.length > 0 ? (
                                        absentStudents.map(student => (
                                            <TableRow key={student.id}>
                                                <TableCell>{student.name}</TableCell>
                                                <TableCell className="text-right"><XCircle className="h-5 w-5 text-gray-400 inline" /></TableCell>
                                            </TableRow>
                                        ))
                                     ) : (
                                         <TableRow><TableCell colSpan={2} className="text-center h-24">All students are present.</TableCell></TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}

export default AdminSessionDetailPage;
