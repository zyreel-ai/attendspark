'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Check, X, FileText, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const mockAttendanceCorrections = [
    { id: 1, student: 'Ravi Kumar (21CS088)', class: 'Data Structures', date: '2024-07-29', reason: 'Medical emergency', proof: true },
    { id: 2, student: 'Priya Singh (22EC012)', class: 'Digital Logic', date: '2024-07-28', reason: 'System glitch, was present', proof: false },
];
const mockLeaveRequests = [
    { id: 3, faculty: 'Mr. Sharma', dates: '2024-08-05 to 2024-08-07', substitute: 'Dr. Verma', reason: 'Family function' },
];

export default function ProfessorApprovalsPage() {
    const [activeTab, setActiveTab] = useState('attendance');

    const handleAction = (id: number, action: 'approve' | 'reject') => {
        toast.success(`Request #${id} has been ${action}d.`);
    };

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">My Approvals</h1>
                <p className="text-muted-foreground">Single inbox for everything that needs your sign-off.</p>
            </div>
            
            <Card>
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <CardHeader>
                        <TabsList className="grid w-full grid-cols-4">
                            <TabsTrigger value="attendance">Attendance Corrections</TabsTrigger>
                            <TabsTrigger value="leave">Faculty Leave</TabsTrigger>
                            <TabsTrigger value="timetable">Timetable Changes</TabsTrigger>
                            <TabsTrigger value="exam">Exam Duties</TabsTrigger>
                        </TabsList>
                    </CardHeader>
                    <CardContent>
                        <TabsContent value="attendance">
                            <div className="space-y-4">
                                {mockAttendanceCorrections.map(req => (
                                    <Card key={req.id}>
                                        <CardHeader>
                                            <CardTitle className="text-base">{req.student}</CardTitle>
                                            <CardDescription>{req.class} on {req.date}</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <p className="text-sm">{req.reason}</p>
                                            {req.proof && <Badge className="mt-2">Proof Attached</Badge>}
                                        </CardContent>
                                        <CardContent className="flex justify-end gap-2">
                                            <Button variant="ghost" size="sm"><FileText className="mr-2 h-4 w-4" /> View Proof</Button>
                                            <Button variant="outline" size="sm" onClick={() => handleAction(req.id, 'reject')}><X className="mr-2 h-4 w-4" /> Reject</Button>
                                            <Button size="sm" onClick={() => handleAction(req.id, 'approve')}><Check className="mr-2 h-4 w-4" /> Approve</Button>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </TabsContent>
                         <TabsContent value="leave">
                             <div className="space-y-4">
                                {mockLeaveRequests.map(req => (
                                    <Card key={req.id}>
                                        <CardHeader>
                                            <CardTitle className="text-base">Leave Request: {req.faculty}</CardTitle>
                                            <CardDescription>Dates: {req.dates}</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <p>Reason: {req.reason}</p>
                                            <p>Substitute: {req.substitute}</p>
                                        </CardContent>
                                        <CardContent className="flex justify-end gap-2">
                                             <Button variant="outline" size="sm" onClick={() => handleAction(req.id, 'reject')}><X className="mr-2 h-4 w-4" /> Reject</Button>
                                            <Button size="sm" onClick={() => handleAction(req.id, 'approve')}><Check className="mr-2 h-4 w-4" /> Approve</Button>
                                        </CardContent>
                                    </Card>
                                ))}
                             </div>
                        </TabsContent>
                         <TabsContent value="timetable">
                             <div className="text-center text-muted-foreground py-16">
                                 <Clock className="h-10 w-10 mx-auto mb-2" />
                                 No pending timetable change requests.
                            </div>
                         </TabsContent>
                         <TabsContent value="exam">
                              <div className="text-center text-muted-foreground py-16">
                                 <Clock className="h-10 w-10 mx-auto mb-2" />
                                 No pending exam duty assignments.
                            </div>
                         </TabsContent>
                    </CardContent>
                </Tabs>
            </Card>
        </main>
    );
}