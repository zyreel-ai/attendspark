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
import { useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useMemoFirebase } from '@/firebase';

// NOTE: In a real app, subjects would be a subcollection on the user document
// or linked via a courses collection. For this prototype, we assume they are
// part of a (hypothetical) `academics` field on the user profile.
// This is a placeholder structure.
type Subject = {
  subjectCode: string;
  subjectName: string;
  attendance: number;
};

export default function AcademicsPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  // This is a placeholder for how you might fetch related academic data.
  // In a real app, this query would be more complex, likely fetching from a
  // 'courses' or 'enrollments' collection where the student's ID is present.
  const subjectsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    // This is a SIMULATED query. In a real scenario, you'd query a collection
    // like 'userAcademics' or 'enrollments'.
    // Since we don't have that collection, this will return empty.
    // We will use mock data for the UI display.
    return query(collection(firestore, 'users'), where('id', '==', user.id));
  }, [firestore, user]);

  const { data: academicData, isLoading: isAcademicsLoading } = useCollection(subjectsQuery);

  const isLoading = isUserLoading || isAcademicsLoading;

  if (isLoading || !user) {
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
  
  // MOCK DATA for display purposes until backend collections are built out.
  const mockSubjects: Subject[] = [
    { subjectCode: "CS301", subjectName: "Data Structures", attendance: 80 },
    { subjectCode: "MA302", subjectName: "Mathematics III", attendance: 65 },
    { subjectCode: "EC303", subjectName: "Digital Circuits", attendance: 75 },
    { subjectCode: "CS304", subjectName: "Algorithms", attendance: 90 },
  ];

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
                {mockSubjects.map((subject) => (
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
