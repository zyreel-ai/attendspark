'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Calendar, Activity, Users, ShieldAlert } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const trendData = [
  { name: 'Jul 1', Attendance: 88, Events: null },
  { name: 'Jul 8', Attendance: 91, Events: 'Mid-Term Exams' },
  { name: 'Jul 15', Attendance: 85, Events: null },
  { name: 'Jul 22', Attendance: 93, Events: null },
  { name: 'Jul 29', Attendance: 95, Events: null },
];
const subjectMatrixData = [
  { subject: 'Data Structures', 'Sec A': 95, 'Sec B': 92, 'Sec C': 88 },
  { subject: 'Algorithms', 'Sec A': 89, 'Sec B': 91, 'Sec C': 85 },
  { subject: 'OS', 'Sec A': 82, 'Sec B': 88, 'Sec C': 80 },
];
const facultyPunctuality = [
    { name: 'Dr. Verma', Punctuality: 98},
    { name: 'Mr. Kumar', Punctuality: 95},
    { name: 'Mrs. Singh', Punctuality: 92},
]


export default function ProfessorAnalyticsPage() {
    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                    <h1 className="text-2xl font-semibold">Department Analytics Pro</h1>
                    <p className="text-muted-foreground">Deep-dive analytical dashboard for senior faculty.</p>
                </div>
                 <Button><Download className="mr-2 h-4 w-4"/> Export Full Analytics PDF</Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                 <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Attendance Trend Analyzer (90 Days)</CardTitle>
                        <CardDescription>Interactive chart with event markers for exams, holidays, and fests.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Line type="monotone" dataKey="Attendance" stroke="#8884d8" strokeWidth={2} name="Avg. Attendance %" />
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader>
                        <CardTitle>Subject-wise Performance Matrix</CardTitle>
                        <CardDescription>Heat map comparing attendance across subjects and sections.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-72">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={subjectMatrixData} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" />
                                <YAxis dataKey="subject" type="category" width={100} />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="Sec A" fill="#8884d8" />
                                <Bar dataKey="Sec B" fill="#82ca9d" />
                                <Bar dataKey="Sec C" fill="#ffc658" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Faculty Punctuality Leaderboard</CardTitle>
                        <CardDescription>Punctuality scores for faculty in your department.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={facultyPunctuality}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis domain={[80, 100]} />
                                <Tooltip />
                                <Bar dataKey="Punctuality" fill="#82ca9d" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                 <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>AI-Powered Insights</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-lg bg-amber-50 border-amber-200 border">
                            <h4 className="font-semibold flex items-center gap-2"><Activity className="h-5 w-5"/> Predictive Drop Alert</h4>
                            <p className="text-sm mt-1">18 students from 3rd Year, Section B are likely to fall below 75% attendance next month based on current trends.</p>
                        </div>
                        <div className="p-4 rounded-lg bg-rose-50 border-rose-200 border">
                             <h4 className="font-semibold flex items-center gap-2"><ShieldAlert className="h-5 w-5"/> Proxy Heatmap</h4>
                            <p className="text-sm mt-1">Highest proxy attempts detected in Room 301 during the 11 AM - 12 PM slot on Fridays.</p>
                        </div>
                    </CardContent>
                </Card>

            </div>
        </main>
    );
}
