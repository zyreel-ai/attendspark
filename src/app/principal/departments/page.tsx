'use client';
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TrendingUp, TrendingDown, Minus, MessageSquare, Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

interface DepartmentData {
    id: string;
    name: string;
    hod?: string; // HOD name
    attendance: number;
    academicScore: number;
    disciplineScore: number;
}

interface PublicProfile {
    id: string;
    name: string;
    role: 'student' | 'faculty' | 'admin';
    designation?: string;
    department?: string;
}

interface AttendanceRecord {
    id: string;
    studentId: string;
    status: 'present' | 'absent' | 'accepted' | 'rejected';
    department?: string; // Denormalized for easier querying
}

const getPerformanceIndicator = (score: number) => {
    if (score >= 85) return { color: 'bg-green-500', Icon: TrendingUp, label: 'Excellent' };
    if (score >= 75) return { color: 'bg-yellow-500', Icon: Minus, label: 'Good' };
    return { color: 'bg-red-500', Icon: TrendingDown, label: 'Needs Improvement' };
};

const DepartmentCard = ({ dept }: { dept: DepartmentData }) => {
    const overallScore = Math.round((dept.attendance + dept.academicScore + dept.disciplineScore) / 3);
    const { color, Icon, label } = getPerformanceIndicator(overallScore);

    return (
        <Card className="flex flex-col animate-slideUpAndFade">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{dept.name}</CardTitle>
                        <CardDescription>HOD: {dept.hod || 'N/A'}</CardDescription>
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
    const firestore = useFirestore();
    const [sortBy, setSortBy] = useState('attendance');

    const profilesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'public_profiles')) : null, [firestore]);
    const { data: profiles, isLoading: profilesLoading } = useCollection<PublicProfile>(profilesQuery);
    
    // In a real app, this would be a more complex aggregation. For now, we simulate scores.
    const departmentData = useMemo((): DepartmentData[] => {
        if (!profiles) return [];

        const departments: Record<string, { name: string; hod?: string; students: Set<string> }> = {};
        const hods: Record<string, string> = {};

        profiles.forEach(p => {
            if (p.department) {
                if (!departments[p.department]) {
                    departments[p.department] = { name: p.department, students: new Set() };
                }
                if (p.role === 'student') {
                    departments[p.department].students.add(p.id);
                }
                if (p.designation === 'HOD' && p.department) {
                    hods[p.department] = p.name;
                }
            }
        });
        
        Object.keys(departments).forEach(deptName => {
            if(hods[deptName]) {
                departments[deptName].hod = hods[deptName];
            }
        });

        // This is where real attendance and score data would be calculated.
        // We'll use mock scores for demonstration.
        return Object.entries(departments).map(([id, data]) => ({
            id,
            name: data.name,
            hod: data.hod,
            attendance: 70 + Math.floor(Math.random() * 25), // 70-95%
            academicScore: 75 + Math.floor(Math.random() * 20), // 75-95%
            disciplineScore: 80 + Math.floor(Math.random() * 18), // 80-98%
        }));

    }, [profiles]);

    const sortedDepartments = useMemo(() => {
        return [...departmentData].sort((a, b) => (b as any)[sortBy] - (a as any)[sortBy]);
    }, [departmentData, sortBy]);
    
    const isLoading = profilesLoading;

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
                    <Button disabled={isLoading}><Download className="mr-2 h-4 w-4"/> Export Report</Button>
                </div>
            </div>

             <Card>
                <CardHeader>
                    <CardTitle>Department Leaderboard</CardTitle>
                    <CardDescription>Departments ranked by {sortBy.replace('Score', '')}.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {isLoading && Array.from({length:6}).map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
                    {!isLoading && sortedDepartments.map((dept, index) => (
                        <DepartmentCard key={dept.id} dept={dept} />
                    ))}
                </CardContent>
            </Card>

             <Card>
                <CardHeader>
                    <CardTitle>Department Trends</CardTitle>
                    <CardDescription>Performance Comparison</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                     {isLoading ? <Skeleton className="h-full w-full" /> : (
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
                     )}
                </CardContent>
            </Card>
        </main>
    );
}
