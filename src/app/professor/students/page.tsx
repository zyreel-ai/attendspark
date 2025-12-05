'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, MessageSquare, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const mockStudents = [
  { id: '21CS045', name: 'Mark Anderson', attendance: 72, proxyScore: 85 },
  { id: '20EC112', name: 'Sarah Lee', attendance: 94, proxyScore: 10 },
  { id: '22ME089', name: 'John Smith', attendance: 80, proxyScore: 20 },
  { id: '21CV033', name: 'Emily White', attendance: 74, proxyScore: 60 },
  { id: '21IT005', name: 'David Green', attendance: 61, proxyScore: 45 },
  { id: '20CS210', name: 'Jessica Blue', attendance: 95, proxyScore: 5 },
];

const getRiskColor = (score: number) => {
    if (score > 75) return 'text-red-600';
    if (score > 50) return 'text-amber-600';
    return 'text-green-600';
}

export default function ProfessorStudentsPage() {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredStudents = mockStudents.filter(s =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    const redZoneStudents = mockStudents.filter(s => s.attendance < 75).sort((a,b) => a.attendance - b.attendance);

    const handleSendWarning = () => {
        toast.info(`Sending bulk warnings to ${redZoneStudents.length} students and their parents.`);
    };

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">Student Watch</h1>
                <p className="text-muted-foreground">Mentorship and tracking dashboard for department students.</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-1">
                    <CardHeader>
                        <CardTitle className="text-red-600">Red-Zone Students (&lt;75%)</CardTitle>
                        <CardDescription>Priority list of students requiring immediate attention.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {redZoneStudents.map(s => (
                            <div key={s.id} className="flex justify-between items-center p-2 border rounded-lg">
                                <div>
                                    <p className="font-medium">{s.name}</p>
                                    <p className="text-xs text-muted-foreground">{s.id}</p>
                                </div>
                                <p className="font-bold text-red-600">{s.attendance}%</p>
                            </div>
                        ))}
                    </CardContent>
                    <CardContent>
                        <Button className="w-full" onClick={handleSendWarning}>Send Warning to Parents</Button>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Student Directory</CardTitle>
                         <div className="relative mt-2">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by name or roll no..."
                                className="pl-8 w-full"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </CardHeader>
                    <CardContent className="max-h-[500px] overflow-y-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Attendance</TableHead>
                                    <TableHead>Proxy Score</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredStudents.map(s => (
                                    <TableRow key={s.id}>
                                        <TableCell>
                                            <p className="font-medium">{s.name}</p>
                                            <p className="text-xs text-muted-foreground">{s.id}</p>
                                        </TableCell>
                                        <TableCell className={`font-bold ${s.attendance < 75 ? 'text-red-600' : 'text-green-600'}`}>{s.attendance}%</TableCell>
                                        <TableCell className={`font-bold ${getRiskColor(s.proxyScore)}`}>{s.proxyScore}/100</TableCell>
                                        <TableCell className="text-right">
                                             <Button variant="ghost" size="icon"><Phone className="h-4 w-4"/></Button>
                                             <Button variant="ghost" size="icon"><MessageSquare className="h-4 w-4"/></Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}