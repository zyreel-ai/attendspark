'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TrendingUp, TrendingDown, UserCheck, UserX } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, collectionGroup } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

interface UserProfile {
    id: string;
    name: string;
    role: 'student' | 'faculty' | 'admin';
    department?: string;
}

interface AttendanceRecord {
    id: string;
    facultyId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
}

const isPresentStatus = (status: AttendanceRecord['status']) => status === 'present' || status === 'accepted';
const isCountableStatus = (status: AttendanceRecord['status']) => isPresentStatus(status) || status === 'absent' || status === 'rejected';

export default function HODFacultyPage() {
    const firestore = useFirestore();
    const { user } = useUser();

    const hodProfileQuery = useMemoFirebase(() => firestore && user ? query(collection(firestore, 'users'), where('__name__', '==', user.uid)) : null, [firestore, user]);
    const { data: hodProfileData, isLoading: hodProfileLoading } = useCollection<UserProfile>(hodProfileQuery);
    const hodDepartment = hodProfileData?.[0]?.department;

    const facultyQuery = useMemoFirebase(() => {
        if (!firestore || !hodDepartment) return null;
        return query(collection(firestore, 'public_profiles'), where('role', '==', 'faculty'), where('department', '==', hodDepartment));
    }, [firestore, hodDepartment]);
    const { data: faculty, isLoading: facultyLoading } = useCollection<UserProfile>(facultyQuery);

    const facultyIds = useMemo(() => faculty?.map(f => f.id) || [], [faculty]);

    const attendanceQuery = useMemoFirebase(() => {
        if (!firestore || facultyIds.length === 0) return null;
        return query(collectionGroup(firestore, 'attendance'), where('facultyId', 'in', facultyIds));
    }, [firestore, facultyIds]);
    const { data: attendanceRecords, isLoading: attendanceLoading } = useCollection<AttendanceRecord>(attendanceQuery);

    const facultyStats = useMemo(() => {
        if (!faculty || !attendanceRecords) return [];
        return faculty.map(f => {
            const records = attendanceRecords.filter(r => r.facultyId === f.id && isCountableStatus(r.status));
            const present = records.filter(r => isPresentStatus(r.status)).length;
            const total = records.length;
            const attendance = total > 0 ? Math.round((present / total) * 100) : 100;
            // Mocking other stats for now
            const classesTaken = total; 
            const syllabusCompletion = 90 + Math.floor(Math.random() * 10);
            const perfScore = Math.round(attendance * 0.7 + syllabusCompletion * 0.3);
            return { ...f, attendance, classesTaken, syllabusCompletion, perfScore };
        }).sort((a,b) => b.perfScore - a.perfScore);
    }, [faculty, attendanceRecords]);

    const isLoading = hodProfileLoading || facultyLoading || attendanceLoading;

    const topPerformer = facultyStats[0];
    const needsImprovement = facultyStats[facultyStats.length - 1];
    const avgAttendance = facultyStats.length > 0 ? Math.round(facultyStats.reduce((acc, f) => acc + f.attendance, 0) / facultyStats.length) : 0;
    const avgSyllabus = facultyStats.length > 0 ? Math.round(facultyStats.reduce((acc, f) => acc + f.syllabusCompletion, 0) / facultyStats.length) : 0;

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Faculty Performance</h1>
                <p className="text-muted-foreground">Monitor and measure teaching efficiency and attendance for your department.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                 <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Avg. Faculty Attendance</CardTitle></CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12"/> : <div className="text-2xl font-bold">{avgAttendance}%</div>}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Avg. Syllabus Completion</CardTitle></CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-8 w-12"/> : <div className="text-2xl font-bold">{avgSyllabus}%</div>}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Top Performer</CardTitle></CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-6 w-32"/> : <div className="text-lg font-bold flex items-center gap-2"><UserCheck className="h-5 w-5 text-green-500" /> {topPerformer?.name || 'N/A'}</div>}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Needs Improvement</CardTitle></CardHeader>
                    <CardContent>{isLoading ? <Skeleton className="h-6 w-32"/> : <div className="text-lg font-bold flex items-center gap-2"><UserX className="h-5 w-5 text-red-500" /> {needsImprovement?.name || 'N/A'}</div>}</CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Faculty List</CardTitle>
                    <CardDescription>Detailed statistics for all faculty in your department.</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Faculty Name</TableHead>
                                    <TableHead>Attendance</TableHead>
                                    <TableHead>Syllabus Completion</TableHead>
                                    <TableHead>Overall Score</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading && Array.from({length: 4}).map((_, i) => <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-10 w-full" /></TableCell></TableRow>)}
                                {!isLoading && facultyStats.map(faculty => (
                                    <TableRow key={faculty.id}>
                                        <TableCell className="font-medium">{faculty.name}</TableCell>
                                        <TableCell>{faculty.attendance}%</TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Progress value={faculty.syllabusCompletion} className="w-32" />
                                                <span>{faculty.syllabusCompletion}%</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-bold">{faculty.perfScore}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="sm">View Logs</Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {!isLoading && facultyStats.length === 0 && <TableRow><TableCell colSpan={5} className="h-24 text-center">No faculty found in this department.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

        </main>
    );
}
