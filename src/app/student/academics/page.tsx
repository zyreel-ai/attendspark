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

// This structure should align with how you model courses/subjects for a user.
type Subject = {
  subjectCode: string;
  subjectName: string;
  attendance: number;
};

export default function AcademicsPage() {
  const { user, isUserLoading } = useUser();

  // In a real app, this would be fetched from a subcollection on the user doc.
  // For now, we derive it from the user object if available, otherwise show empty.
  const subjects = (user as any)?.subjects || [];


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
          <CardHeader>
            <CardTitle>Subject-wise Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            {subjects.length > 0 ? (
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
            ) : (
                <div className="text-center text-muted-foreground p-8">
                    No academic data available yet.
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
