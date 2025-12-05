'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Mail, CalendarPlus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

const monthlyAttendanceData = [
  { name: 'Jan', attendance: 88 },
  { name: 'Feb', attendance: 91 },
  { name: 'Mar', attendance: 90 },
  { name: 'Apr', attendance: 93 },
  { name: 'May', attendance: 85 },
  { name: 'Jun', attendance: 92 },
];

const departmentData = [
    { name: 'IT', percentage: 95 },
    { name: 'CSE', percentage: 92 },
    { name: 'EEE', percentage: 88 },
    { name: 'ECE', percentage: 85 },
    { name: 'CIVIL', percentage: 79 },
    { name: 'MECH', percentage: 74 },
];

const topDepartments = departmentData.slice(0, 3);
const bottomDepartments = departmentData.slice(-3);


export default function MDReportsPage() {
    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
             <div>
                <h1 className="text-2xl font-semibold">Executive Reports</h1>
                <p className="text-muted-foreground">One-page monthly visual health check for management.</p>
            </div>
            
            <div className="space-y-8">
                 <Card className="text-center">
                    <CardHeader>
                        <CardTitle>Institution Health Score</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="mx-auto h-48 w-48 relative">
                             <svg className="w-full h-full" viewBox="0 0 36 36">
                                <path className="text-muted" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="2.5"></path>
                                <path className="text-green-500" strokeDasharray="92, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"></path>
                            </svg>
                             <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-5xl font-bold text-green-500">92</span>
                                <span className="text-sm text-muted-foreground">/ 100</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Card>
                        <CardHeader><CardTitle>Monthly Attendance Trend (6 Months)</CardTitle></CardHeader>
                        <CardContent className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={monthlyAttendanceData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip />
                                    <Line type="monotone" dataKey="attendance" stroke="#8884d8" strokeWidth={2} name="Attendance %" />
                                </LineChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                    <div className="grid grid-cols-2 gap-4">
                        <Card><CardHeader><CardTitle>Faculty Punctuality</CardTitle></CardHeader><CardContent className="text-4xl font-bold text-green-600">98%</CardContent></Card>
                        <Card><CardHeader><CardTitle>Proxy Attempts Blocked</CardTitle></CardHeader><CardContent className="text-4xl font-bold text-amber-600">128</CardContent></Card>
                        <Card><CardHeader><CardTitle>Students at Risk (&lt;65%)</CardTitle></CardHeader><CardContent className="text-4xl font-bold text-red-600">42</CardContent></Card>
                        <Card><CardHeader><CardTitle>Revenue Impact (Est.)</CardTitle></CardHeader><CardContent className="text-3xl font-bold">$12,600</CardContent></Card>
                    </div>
                </div>

                <Card>
                    <CardHeader><CardTitle>Department Performance Snapshot</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <h3 className="font-semibold text-green-600 mb-2">Top 3 Departments</h3>
                            <div className="space-y-3">
                                {topDepartments.map(dept => (
                                    <div key={dept.name} className="flex items-center justify-between p-2 border rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <Avatar><AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${dept.name}`} /><AvatarFallback>{dept.name.substring(0,2)}</AvatarFallback></Avatar>
                                            <div>
                                                <p className="font-medium">{dept.name}</p>
                                                <p className="text-xs text-muted-foreground">HOD: Dr. Doe</p>
                                            </div>
                                        </div>
                                        <p className="text-lg font-bold">{dept.percentage}%</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                         <div>
                            <h3 className="font-semibold text-red-600 mb-2">Bottom 3 Departments</h3>
                             <div className="space-y-3">
                                {bottomDepartments.map(dept => (
                                    <div key={dept.name} className="flex items-center justify-between p-2 border rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <Avatar><AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${dept.name}`} /><AvatarFallback>{dept.name.substring(0,2)}</AvatarFallback></Avatar>
                                            <div>
                                                <p className="font-medium">{dept.name}</p>
                                                <p className="text-xs text-muted-foreground">HOD: Dr. Smith</p>
                                            </div>
                                        </div>
                                        <p className="text-lg font-bold">{dept.percentage}%</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader><CardTitle>Actions</CardTitle></CardHeader>
                    <CardContent className="flex flex-wrap gap-4">
                        <Button><Download className="mr-2 h-4 w-4"/> Download Full Monthly Report (PDF)</Button>
                        <Button variant="outline"><Mail className="mr-2 h-4 w-4"/> Email to Board Members</Button>
                        <Button variant="outline"><CalendarPlus className="mr-2 h-4 w-4"/> Schedule Board Presentation</Button>
                    </CardContent>
                 </Card>
            </div>
        </main>
    );
}