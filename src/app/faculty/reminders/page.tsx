
'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MessageSquare, Send, UserX } from 'lucide-react';
import { toast } from 'sonner';

const mockDefaulters = [
  { id: '21CS045', name: 'Mark Anderson', attendance: 72, parentContacted: false },
  { id: '21CV033', name: 'Emily White', attendance: 74, parentContacted: true },
  { id: '21IT005', name: 'David Green', attendance: 61, parentContacted: false },
];

export default function FacultyRemindersPage() {
    const [defaulters, setDefaulters] = useState(mockDefaulters);

    const handleSendReminder = (studentId: string) => {
        toast.info(`Sending low attendance warning to student ${studentId} and their parent.`);
        setDefaulters(prev => prev.map(s => s.id === studentId ? { ...s, parentContacted: true } : s));
    }

    const handleBulkSend = () => {
        const uncontacted = defaulters.filter(s => !s.parentContacted);
        if (uncontacted.length > 0) {
            toast.info(`Sending bulk warnings to ${uncontacted.length} students/parents.`);
            setDefaulters(prev => prev.map(s => ({ ...s, parentContacted: true })));
        } else {
            toast.success("All parents have already been contacted.");
        }
    }

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Low Attendance Reminders</h1>
                    <p className="text-muted-foreground">Manage and send warnings to students with attendance below 75%.</p>
                </div>
                <Button onClick={handleBulkSend}>
                    <Send className="mr-2 h-4 w-4" /> Send Bulk Reminders
                </Button>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <UserX className="h-5 w-5 text-destructive" />
                        Defaulter List
                    </CardTitle>
                    <CardDescription>
                        This list shows students in your classes who are below the 75% attendance threshold.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Attendance</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {defaulters.length === 0 && (
                                    <TableRow><TableCell colSpan={4} className="h-24 text-center">No defaulters found in your classes.</TableCell></TableRow>
                                )}
                                {defaulters.map(student => (
                                    <TableRow key={student.id}>
                                        <TableCell>
                                            <div className="font-medium">{student.name}</div>
                                            <div className="text-xs text-muted-foreground">{student.id}</div>
                                        </TableCell>
                                        <TableCell className="font-bold text-red-600">{student.attendance}%</TableCell>
                                        <TableCell>
                                            {student.parentContacted ? 
                                                <span className="text-sm text-green-600">Contacted</span> : 
                                                <span className="text-sm text-yellow-600">Pending</span>
                                            }
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button 
                                                variant="outline" 
                                                size="sm" 
                                                onClick={() => handleSendReminder(student.id)} 
                                                disabled={student.parentContacted}
                                            >
                                                <MessageSquare className="mr-2 h-4 w-4" /> 
                                                {student.parentContacted ? 'Sent' : 'Send'}
                                            </Button>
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
