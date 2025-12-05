
'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TrendingUp, TrendingDown, UserCheck, UserX } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

const mockFaculty = [
    { id: 1, name: 'Dr. Anjali Verma', attendance: 98, classesTaken: 40, syllabusCompletion: 100, perfScore: 97 },
    { id: 2, name: 'Mr. Suresh Kumar', attendance: 92, classesTaken: 38, syllabusCompletion: 95, perfScore: 91 },
    { id: 3, name: 'Dr. Priya Sharma', attendance: 85, classesTaken: 42, syllabusCompletion: 88, perfScore: 86 },
    { id: 4, name: 'Mr. Rajesh Gupta', attendance: 99, classesTaken: 45, syllabusCompletion: 100, perfScore: 99 },
    { id: 5, name: 'Mrs. Sunita Rao', attendance: 78, classesTaken: 35, syllabusCompletion: 80, perfScore: 79 },
];

export default function HODFacultyPage() {

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Faculty Performance</h1>
                <p className="text-muted-foreground">Monitor and measure teaching efficiency and attendance for your department.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                 <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Avg. Faculty Attendance</CardTitle></CardHeader>
                    <CardContent><div className="text-2xl font-bold">91%</div></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Avg. Syllabus Completion</CardTitle></CardHeader>
                    <CardContent><div className="text-2xl font-bold">94%</div></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Top Performer</CardTitle></CardHeader>
                    <CardContent><div className="text-lg font-bold flex items-center gap-2"><UserCheck className="h-5 w-5 text-green-500" /> Mr. Rajesh Gupta</div></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Needs Improvement</CardTitle></CardHeader>
                    <CardContent><div className="text-lg font-bold flex items-center gap-2"><UserX className="h-5 w-5 text-red-500" /> Mrs. Sunita Rao</div></CardContent>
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
                                {mockFaculty.map(faculty => (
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
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

        </main>
    );
}
