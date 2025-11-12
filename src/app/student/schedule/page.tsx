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
import { Badge } from '@/components/ui/badge';
import { useState, useEffect } from 'react';

const daysOfWeek = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

// NOTE: This is MOCK data. In a real application, this schedule would be
// fetched from Firestore, likely from a 'courses' or 'enrollments' collection
// linked to the student.
const MOCK_SCHEDULE = [
    { day: "Monday", time: "09:30 - 10:30", subjectName: "Data Structures", subjectCode: "CS301", facultyName: "Dr. S. Verma", location: "B-201" },
    { day: "Monday", time: "10:30 - 11:30", subjectName: "Mathematics III", subjectCode: "MA302", facultyName: "Prof. R. Gupta", location: "A-105" },
    { day: "Tuesday", time: "09:30 - 10:30", subjectName: "Digital Circuits", subjectCode: "EC303", facultyName: "Dr. P. Sharma", location: "C-302" },
    { day: "Tuesday", time: "11:30 - 12:30", subjectName: "Algorithms", subjectCode: "CS304", facultyName: "Dr. A. Khan", location: "B-202" },
    { day: "Wednesday", time: "09:30 - 10:30", subjectName: "Data Structures", subjectCode: "CS301", facultyName: "Dr. S. Verma", location: "B-201" },
];


export default function SchedulePage() {
  const [currentDay, setCurrentDay] = useState('');

  useEffect(() => {
    // This ensures the code runs only on the client, avoiding hydration mismatch
    const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    setCurrentDay(day);
  }, []);

  const scheduleByDay = daysOfWeek.map((day) => ({
    day,
    classes: MOCK_SCHEDULE
      .filter((s) => s.day === day)
      .sort((a, b) => a.time.localeCompare(b.time)),
  }));

  return (
    <DashboardLayout title="My Schedule" allowedRoles={['student']} showBackButton>
      <div className="space-y-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">
              Here is your class schedule for the week.
            </p>
          </CardContent>
        </Card>

        {scheduleByDay.map(({ day, classes }) =>
          classes.length > 0 ? (
            <Card
              key={day}
              className={
                currentDay === day
                  ? 'border-primary'
                  : ''
              }
            >
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{day}</span>
                  {currentDay === day && (
                    <Badge variant="default">Today</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[120px]">Time</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Location</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {classes.map((c) => (
                      <TableRow key={`${day}-${c.time}`}>
                        <TableCell className="font-mono">{c.time}</TableCell>
                        <TableCell>
                          <div className="font-medium">{c.subjectName}</div>
                          <div className="text-sm text-muted-foreground">
                            {c.facultyName}
                          </div>
                        </TableCell>
                        <TableCell>{c.location}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : null
        )}
      </div>
    </DashboardLayout>
  );
}
