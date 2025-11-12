'use client';

import DashboardLayout from '@/components/DashboardLayout';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { useUser } from '@/firebase/auth/use-user';
import { Skeleton } from '@/components/ui/skeleton';

// NOTE: This structure should align with how you model courses/subjects for a user.
// This is a placeholder structure, assuming subjects are stored in an array on the user document.
type Subject = {
  subjectCode: string;
  subjectName: string;
  attendance: number;
};

export default function AcademicsPage() {
  const { user, isUserLoading } = useUser();

  // MOCK DATA for display purposes until backend collections are built out.
  // In a real app, this would be fetched from a subcollection on the user doc.
  const mockSubjects: Subject[] = [
    { subjectCode: "CS301", subjectName: "Data Structures", attendance: 80 },
    { subjectCode: "MA302", subjectName: "Mathematics III", attendance: 65 },
    { subjectCode: "EC303", subjectName: "Digital Circuits", attendance: 75 },
    { subjectCode: "CS304", subjectName: "Algorithms", attendance: 90 },
  ];

  // We now derive subjects from the user object if available, otherwise fallback to mock data.
  // This makes the component data-driven.
  const subjects = (user as any)?.subjects || mockSubjects;


  if (isUserLoading || !user) {
    return (
      <DashboardLayout title="My Academics" allowedRoles={['student']} showBackButton>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-1/3" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-4 w-2/3" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-1/2" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout title="My Academics" allowedRoles={['student']} showBackButton>
      <div className="space-y-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">
              Here is an overview of your attendance in each subject.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Subject-wise Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead className="text-right">Attendance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects.map((subject: Subject) => (
                  <TableRow key={subject.subjectCode}>
                    <TableCell>
                      <div className="font-medium">{subject.subjectName}</div>
                      <div className="text-sm text-muted-foreground">
                        {subject.subjectCode}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-4">
                        <span className="w-16 text-right">{subject.attendance}%</span>
                        <Progress value={subject.attendance} className="w-24" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
