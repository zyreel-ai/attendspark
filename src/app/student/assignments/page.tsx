'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// MOCK DATA for assignments. In a real app, this would be fetched from Firestore.
const MOCK_ASSIGNMENTS = [
  {
    id: 'asgn1',
    subjectName: 'Algorithms',
    title: 'Implement Dijkstra\'s Algorithm',
    dueDate: '2024-08-25',
    status: 'Pending',
  },
  {
    id: 'asgn2',
    subjectName: 'Data Structures',
    title: 'Analysis of Tree Traversals',
    dueDate: '2024-08-22',
    status: 'Pending',
  },
  {
    id: 'asgn3',
    subjectName: 'Digital Circuits',
    title: 'Lab Report: Logic Gates Simulation',
    dueDate: '2024-08-20',
    status: 'Submitted',
  },
   {
    id: 'asgn4',
    subjectName: 'Mathematics III',
    title: 'Problem Set 5: Vector Calculus',
    dueDate: '2024-08-30',
    status: 'Pending',
  },
];

type AssignmentStatus = 'Pending' | 'Submitted';

export default function AssignmentsPage() {
  return (
    <DashboardLayout title="My Assignments" allowedRoles={['student']} showBackButton>
      <div className="space-y-6">
        <p className="text-muted-foreground">
          Here is a list of your upcoming and submitted assignments.
        </p>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {MOCK_ASSIGNMENTS.map((assignment) => (
                <Card key={assignment.id} className="flex flex-col">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-xl">{assignment.title}</CardTitle>
                            <Badge variant={assignment.status === 'Submitted' ? 'secondary' : 'destructive'}>
                                {assignment.status}
                            </Badge>
                        </div>
                        <CardDescription>{assignment.subjectName}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-grow">
                        <p className="text-sm text-muted-foreground">
                            Due on: {new Date(assignment.dueDate).toLocaleDateString()}
                        </p>
                    </CardContent>
                    <CardFooter>
                         <Button className="w-full" disabled={assignment.status === 'Submitted'}>
                            {assignment.status === 'Submitted' ? 'View Submission' : 'Submit Now'}
                        </Button>
                    </CardFooter>
                </Card>
            ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
