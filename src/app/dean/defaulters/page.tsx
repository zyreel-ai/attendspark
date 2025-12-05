'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Slider } from '@/components/ui/slider';
import { UserX, MessageSquare, Download, Users } from 'lucide-react';
import { toast } from 'sonner';

// Mock Data
const allStudents = [
    { id: '21CS045', name: 'Mark Anderson', dept: 'CSE', attendance: 72 },
    { id: '20EC112', name: 'Sarah Lee', dept: 'ECE', attendance: 64 },
    { id: '22ME089', name: 'John Smith', dept: 'MECH', attendance: 80 },
    { id: '21CV033', name: 'Emily White', dept: 'CIVIL', attendance: 74 },
    { id: '21IT005', name: 'David Green', dept: 'IT', attendance: 61 },
    { id: '20CS210', name: 'Jessica Blue', dept: 'CSE', attendance: 55 },
    { id: '22EE015', name: 'Michael Brown', dept: 'EEE', attendance: 90 },
];

export default function DefaultersPage() {
    const [threshold, setThreshold] = useState(75);

    const defaulters = useMemo(() => allStudents.filter(s => s.attendance < threshold).sort((a,b) => a.attendance - b.attendance), [threshold]);

    const handleBulkWarning = () => {
        toast.info(`Sending warning messages to ${defaulters.length} students and their parents.`);
    };

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Defaulter Management</h1>
                    <p className="text-muted-foreground">Track and manage students with low attendance across all departments.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Defaulters (&lt;75%)</CardTitle>
                        <UserX className="h-4 w-4 text-destructive" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold">{allStudents.filter(s => s.attendance < 75).length}</div></CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Critical Defaulters (&lt;60%)</CardTitle>
                        <UserX className="h-4 w-4 text-red-700" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold text-red-700">{allStudents.filter(s => s.attendance < 60).length}</div></CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold">{allStudents.length}</div></CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <CardTitle>Defaulter List</CardTitle>
                            <CardDescription>Showing students with attendance below {threshold}%.</CardDescription>
                        </div>
                        <div className="flex items-center gap-4 w-full sm:w-auto">
                            <Slider value={[threshold]} onValueChange={(v) => setThreshold(v[0])} max={90} min={50} step={1} className="w-full sm:w-64" />
                            <span className="text-lg font-bold w-12 text-center">{threshold}%</span>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex justify-end gap-2 mb-4">
                        <Button variant="outline" onClick={handleBulkWarning} disabled={defaulters.length === 0}><MessageSquare className="mr-2 h-4 w-4" /> Bulk Warn</Button>
                        <Button disabled={defaulters.length === 0}><Download className="mr-2 h-4 w-4" /> Export List</Button>
                    </div>
                    <div className="border rounded-md">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student Name</TableHead>
                                <TableHead>Roll Number</TableHead>
                                <TableHead>Department</TableHead>
                                <TableHead className="text-right">Attendance</TableHead>
                                <TableHead className="text-center">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {defaulters.length > 0 ? defaulters.map(student => (
                                <TableRow key={student.id}>
                                    <TableCell className="font-medium">{student.name}</TableCell>
                                    <TableCell>{student.id}</TableCell>
                                    <TableCell>{student.dept}</TableCell>
                                    <TableCell className={`text-right font-bold ${student.attendance < 65 ? 'text-red-600' : 'text-yellow-600'}`}>{student.attendance}%</TableCell>
                                    <TableCell className="text-center">
                                        <Button variant="ghost" size="sm">View Profile</Button>
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                        No students found below {threshold}%.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
