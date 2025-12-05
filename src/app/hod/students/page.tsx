
'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { User, UserX, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';


const mockStudents = [
  { id: '21CS045', name: 'Mark Anderson', section: 'A', year: '3rd', attendance: 72, risk: 'High' },
  { id: '21CS112', name: 'Sarah Lee', section: 'B', year: '3rd', attendance: 94, risk: 'Low' },
  { id: '22CS089', name: 'John Smith', section: 'A', year: '2nd', attendance: 80, risk: 'Low' },
  { id: '21CS033', name: 'Emily White', section: 'A', year: '3rd', attendance: 74, risk: 'Medium' },
  { id: '21CS005', name: 'David Green', section: 'B', year: '3rd', attendance: 61, risk: 'High' },
  { id: '20CS210', name: 'Jessica Blue', section: 'C', year: '4th', attendance: 95, risk: 'Low' },
];

const riskColors: Record<string, string> = {
    High: 'bg-red-100 text-red-800 border-red-200',
    Medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    Low: 'bg-green-100 text-green-800 border-green-200',
}

export default function HODStudentsPage() {

    const totalDefaulters = mockStudents.filter(s => s.attendance < 75).length;
    const atRiskStudents = mockStudents.filter(s => s.attendance < 65).length;

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Student Performance</h1>
                <p className="text-muted-foreground">Monitor student academic attendance and identify problem areas.</p>
            </div>
            
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Department Avg. Attendance</CardTitle></CardHeader>
                    <CardContent><div className="text-2xl font-bold">88%</div></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total Defaulters (&lt;75%)</CardTitle></CardHeader>
                    <CardContent><div className="text-2xl font-bold text-yellow-600">{totalDefaulters}</div></CardContent>
                </Card>
                 <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">At-Risk Students (&lt;65%)</CardTitle></CardHeader>
                    <CardContent><div className="text-2xl font-bold text-red-600">{atRiskStudents}</div></CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader className="flex-col sm:flex-row justify-between items-center">
                    <div>
                        <CardTitle>Student List</CardTitle>
                        <CardDescription>All students in your department.</CardDescription>
                    </div>
                     <div className="flex gap-2 mt-4 sm:mt-0">
                        <Select>
                            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Filter by Year..." /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Years</SelectItem>
                                <SelectItem value="1st">1st Year</SelectItem>
                                <SelectItem value="2nd">2nd Year</SelectItem>
                                <SelectItem value="3rd">3rd Year</SelectItem>
                                <SelectItem value="4th">4th Year</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select>
                            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Filter by Section..." /></SelectTrigger>
                             <SelectContent>
                                <SelectItem value="all">All Sections</SelectItem>
                                <SelectItem value="A">Section A</SelectItem>
                                <SelectItem value="B">Section B</SelectItem>
                                <SelectItem value="C">Section C</SelectItem>
                            </SelectContent>
                        </Select>
                     </div>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student Name</TableHead>
                                    <TableHead>Roll No</TableHead>
                                    <TableHead>Section</TableHead>
                                    <TableHead>Attendance %</TableHead>
                                    <TableHead>Risk</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {mockStudents.map(student => (
                                    <TableRow key={student.id}>
                                        <TableCell className="font-medium">{student.name}</TableCell>
                                        <TableCell>{student.id}</TableCell>
                                        <TableCell>{student.section}</TableCell>
                                        <TableCell className={`font-bold ${student.attendance < 75 ? 'text-yellow-600' : 'text-green-600'}`}>{student.attendance}%</TableCell>
                                        <TableCell><Badge className={riskColors[student.risk]}>{student.risk}</Badge></TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="sm">View Profile</Button>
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
