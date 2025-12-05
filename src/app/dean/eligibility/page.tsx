'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GraduationCap, ShieldAlert, CheckCircle, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

// Mock Data
const eligibilityData = [
    { id: '21CS045', name: 'Mark Anderson', dept: 'CSE', attendance: 72, status: 'At Risk', forecast: 74 },
    { id: '20EC112', name: 'Sarah Lee', dept: 'ECE', attendance: 64, status: 'Not Eligible', forecast: 66 },
    { id: '22ME089', name: 'John Smith', dept: 'MECH', attendance: 80, status: 'Eligible', forecast: 82 },
    { id_ '21CV033', name: 'Emily White', dept: 'CIVIL', attendance: 74, status: 'At Risk', forecast: 76 },
    { id: '21IT005', name: 'David Green', dept: 'IT', attendance: 61, status: 'Not Eligible', forecast: 63 },
    { id: '20CS210', name: 'Jessica Blue', dept: 'CSE', attendance: 95, status: 'Eligible', forecast: 96 },
    { id: '22EE015', name: 'Michael Brown', dept: 'EEE', attendance: 76, status: 'Eligible', forecast: 78 },
];

const statusColors: Record<string, string> = {
    'Eligible': 'bg-green-100 text-green-800',
    'At Risk': 'bg-yellow-100 text-yellow-800',
    'Not Eligible': 'bg-red-100 text-red-800',
}

export default function EligibilityPage() {
    const [departmentFilter, setDepartmentFilter] = useState('all');

    const filteredData = useMemo(() => {
        if (departmentFilter === 'all') return eligibilityData;
        return eligibilityData.filter(s => s.dept === departmentFilter);
    }, [departmentFilter]);
    
    const stats = useMemo(() => {
        const data = filteredData;
        return {
            eligible: data.filter(s => s.status === 'Eligible').length,
            atRisk: data.filter(s => s.status === 'At Risk').length,
            notEligible: data.filter(s => s.status === 'Not Eligible').length,
        }
    }, [filteredData]);

    const handleBlock = (studentId: string) => {
        toast.warning(`Hall ticket for ${studentId} has been blocked.`);
    }

    const uniqueDepartments = ['all', ...new Set(eligibilityData.map(s => s.dept))];


    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Exam Eligibility Tracker</h1>
                <p className="text-muted-foreground">Real-time eligibility status with AI-powered forecasting.</p>
            </div>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Eligible</CardTitle>
                        <CheckCircle className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold">{stats.eligible}</div></CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">At Risk</CardTitle>
                         <ShieldAlert className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold">{stats.atRisk}</div></CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Not Eligible</CardTitle>
                        <GraduationCap className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold text-red-600">{stats.notEligible}</div></CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                     <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <CardTitle>Student Eligibility List</CardTitle>
                            <CardDescription>Hall ticket block/unblock manager.</CardDescription>
                        </div>
                        <div className="flex items-center gap-4">
                             <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                                <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="Filter Department..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {uniqueDepartments.map(d => <SelectItem key={d} value={d}>{d === 'all' ? 'All Departments' : d}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Button><Download className="mr-2 h-4 w-4"/> Export Report</Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Department</TableHead>
                                    <TableHead>Attendance</TableHead>
                                    <TableHead>Eligibility Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredData.map(s => (
                                    <TableRow key={s.id}>
                                        <TableCell>{s.name} ({s.id})</TableCell>
                                        <TableCell>{s.dept}</TableCell>
                                        <TableCell>{s.attendance}% <span className="text-xs text-muted-foreground">(Est. {s.forecast}%)</span></TableCell>
                                        <TableCell><Badge className={statusColors[s.status]}>{s.status}</Badge></TableCell>
                                        <TableCell className="text-right">
                                            {s.status !== 'Eligible' && (
                                                <Button variant="destructive" size="sm" onClick={() => handleBlock(s.id)}>Block Hall Ticket</Button>
                                            )}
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
