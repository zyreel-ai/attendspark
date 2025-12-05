'use client';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TrendingUp, TrendingDown, Minus, MessageSquare, Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// Mock Data
const departmentData = [
    { id: 'cse', name: 'Computer Science', hod: 'Dr. Anjali Verma', attendance: 92, academicScore: 88, disciplineScore: 95, trend: 'up' },
    { id: 'ece', name: 'Electronics & Comm.', hod: 'Dr. Suresh Kumar', attendance: 85, academicScore: 82, disciplineScore: 90, trend: 'up' },
    { id: 'mech', name: 'Mechanical Engg.', hod: 'Dr. Priya Sharma', attendance: 74, academicScore: 78, disciplineScore: 85, trend: 'down' },
    { id: 'civil', name: 'Civil Engineering', hod: 'Mr. Rajesh Gupta', attendance: 79, academicScore: 75, disciplineScore: 88, trend: 'stable' },
    { id: 'eee', name: 'Electrical & Electronics', hod: 'Mrs. Sunita Rao', attendance: 88, academicScore: 85, disciplineScore: 92, trend: 'up' },
    { id: 'it', name: 'Information Technology', hod: 'Dr. Vikram Singh', attendance: 95, academicScore: 91, disciplineScore: 97, trend: 'up' },
];

const getPerformanceIndicator = (score: number) => {
    if (score >= 85) return { color: 'bg-green-500', Icon: TrendingUp, label: 'Excellent' };
    if (score >= 75) return { color: 'bg-yellow-500', Icon: Minus, label: 'Good' };
    return { color: 'bg-red-500', Icon: TrendingDown, label: 'Needs Improvement' };
};

const DepartmentCard = ({ dept }: { dept: typeof departmentData[0] }) => {
    const overallScore = Math.round((dept.attendance + dept.academicScore + dept.disciplineScore) / 3);
    const { color, Icon, label } = getPerformanceIndicator(overallScore);

    return (
        <Card className="flex flex-col">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{dept.name}</CardTitle>
                        <CardDescription>HOD: {dept.hod}</CardDescription>
                    </div>
                    <div className={`flex items-center gap-2 text-sm font-semibold text-white px-2 py-1 rounded-full ${color}`}>
                        <Icon className="h-4 w-4" />
                        <span>{label}</span>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-grow grid grid-cols-3 gap-4 text-center">
                 <div>
                    <p className="text-2xl font-bold">{dept.attendance}%</p>
                    <p className="text-xs text-muted-foreground">Attendance</p>
                </div>
                <div>
                    <p className="text-2xl font-bold">{dept.academicScore}%</p>
                    <p className="text-xs text-muted-foreground">Academics</p>
                </div>
                <div>
                    <p className="text-2xl font-bold">{dept.disciplineScore}%</p>
                    <p className="text-xs text-muted-foreground">Discipline</p>
                </div>
            </CardContent>
             <CardContent>
                <Button variant="outline" className="w-full"><MessageSquare className="mr-2 h-4 w-4" /> Message HOD</Button>
            </CardContent>
        </Card>
    )
}

export default function PrincipalDepartmentsPage() {
    const [sortBy, setSortBy] = useState('attendance');

    const sortedDepartments = [...departmentData].sort((a, b) => (b as any)[sortBy] - (a as any)[sortBy]);

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Departments Summary</h1>
                    <p className="text-muted-foreground">Compare all departments and evaluate HOD performance in real time.</p>
                </div>
                <div className="flex items-center gap-4">
                     <Select value={sortBy} onValueChange={setSortBy}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Sort by..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="attendance">Attendance</SelectItem>
                            <SelectItem value="academicScore">Academics</SelectItem>
                            <SelectItem value="disciplineScore">Discipline</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button><Download className="mr-2 h-4 w-4"/> Export Report</Button>
                </div>
            </div>

             <Card>
                <CardHeader>
                    <CardTitle>Department Leaderboard</CardTitle>
                    <CardDescription>Departments ranked by {sortBy.replace('Score', '')}.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {sortedDepartments.map((dept, index) => (
                        <DepartmentCard key={dept.id} dept={dept} />
                    ))}
                </CardContent>
            </Card>

             <Card>
                <CardHeader>
                    <CardTitle>Department Trends</CardTitle>
                    <CardDescription>6-Month Attendance Trends Comparison</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                     <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={departmentData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="attendance" fill="#8884d8" name="Attendance %" />
                        <Bar dataKey="academicScore" fill="#82ca9d" name="Academic Score %" />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </main>
    );
}