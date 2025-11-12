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
import { useUser } from '@/firebase/auth/use-user';

const daysOfWeek = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export default function SchedulePage() {
  const { user } = useUser();
  const [currentDay, setCurrentDay] = useState('');

  useEffect(() => {
    // This ensures the code runs only on the client, avoiding hydration mismatch
    const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    setCurrentDay(day);
  }, []);

  // In a real application, this schedule would be fetched from Firestore.
  const schedule = (user as any)?.schedule || [];

  const scheduleByDay = daysOfWeek.map((day) => ({
    day,
    classes: schedule
      .filter((s: any) => s.day === day)
      .sort((a: any, b: any) => a.time.localeCompare(b.time)),
  }));

  return (
    <DashboardLayout title="My Schedule" allowedRoles={['student']} showBackButton>
      <div className="space-y-6">
        {scheduleByDay.map(({ day, classes }) =>
          classes.length > 0 ? (
            <Card
              key={day}
              className={`shadow-md transition-all ${
                currentDay === day
                  ? 'border-primary'
                  : ''
              }`}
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
                    {classes.map((c: any) => (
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
         {schedule.length === 0 && (
            <Card className="shadow-md">
                <CardContent className="p-8 text-center text-muted-foreground">
                    Your class schedule has not been set up yet.
                </CardContent>
            </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
