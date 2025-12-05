'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { MessageSquare, Calendar, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const mockFaculty = [
    { id: 1, name: 'Dr. Anjali Verma', designation: 'Associate Professor', punctuality: 98, studentFeedback: 4.8 },
    { id: 2, name: 'Mr. Suresh Kumar', designation: 'Assistant Professor', punctuality: 95, studentFeedback: 4.5 },
    { id: 3, name: 'Dr. Priya Sharma', designation: 'Assistant Professor', punctuality: 92, studentFeedback: 4.3 },
    { id: 4, name: 'Mr. Rajesh Gupta', designation: 'Lecturer', punctuality: 99, studentFeedback: 4.9 },
    { id: 5, name: 'Mrs. Sunita Rao', designation: 'Lecturer', punctuality: 85, studentFeedback: 4.1 },
];

const FacultyCard = ({ faculty }: { faculty: typeof mockFaculty[0] }) => (
    <Card>
        <CardHeader className="flex flex-row items-center gap-4">
             <Avatar className="w-12 h-12">
                <AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${faculty.name}`} alt={faculty.name} />
                <AvatarFallback>{faculty.name.substring(0,2)}</AvatarFallback>
            </Avatar>
            <div>
                <CardTitle>{faculty.name}</CardTitle>
                <CardDescription>{faculty.designation}</CardDescription>
            </div>
        </CardHeader>
        <CardContent className="space-y-4">
             <div>
                <div className="flex justify-between text-sm mb-1"><span className="text-muted-foreground">Punctuality Score</span><span>{faculty.punctuality}%</span></div>
                <Progress value={faculty.punctuality} />
            </div>
             <div>
                <div className="flex justify-between text-sm mb-1"><span className="text-muted-foreground">Student Feedback</span><span>{faculty.studentFeedback}/5.0</span></div>
                <Progress value={faculty.studentFeedback * 20} />
            </div>
        </CardContent>
        <CardContent className="flex gap-2">
            <Button variant="outline" className="w-full"><MessageSquare className="mr-2 h-4 w-4"/> Message</Button>
            <Button className="w-full"><Calendar className="mr-2 h-4 w-4"/> Schedule Meeting</Button>
        </CardContent>
    </Card>
);

export default function ProfessorFacultyPage() {

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 animate-fadeIn">
            <div>
                <h1 className="text-2xl font-semibold">My Faculty Team</h1>
                <p className="text-muted-foreground">Monitor and guide junior faculty under your supervision.</p>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Performance Ranking</CardTitle>
                    <CardDescription>Faculty ranked by overall performance score.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {mockFaculty.sort((a,b) => b.punctuality - a.punctuality).map(faculty => (
                        <FacultyCard key={faculty.id} faculty={faculty} />
                    ))}
                </CardContent>
            </Card>
        </main>
    );
}