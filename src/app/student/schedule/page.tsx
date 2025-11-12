'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { studentKoppulaAnjanData } from '@/lib/profile-data';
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

export default function SchedulePage() {
  const [currentDay, setCurrentDay] = useState('');

  useEffect(() => {
    // This ensures the code runs only on the client, avoiding hydration mismatch
    const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    setCurrentDay(day);
  }, []);

  const scheduleByDay = daysOfWeek.map((day) => ({
    day,
    classes: studentKoppulaAnjanData.schedule
      .filter((s) => s.day === day)
      .sort((a, b) => a.time.localeCompare(b.time)),
  }));

  return (
    <DashboardLayout allowedRoles={['student']}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>My Weekly Schedule</CardTitle>
          </CardHeader>
          <CardContent>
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
