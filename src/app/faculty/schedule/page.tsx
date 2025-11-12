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
import { getWeekScheduleForRole } from '@/lib/schedule-utils';
import type { ScheduleEntry } from '@/lib/schedule-data';

const daysOfWeek = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export default function FacultySchedulePage() {
  const { user } = useUser();
  const [scheduleByDay, setScheduleByDay] = useState<
    { day: string; classes: ScheduleEntry[] }[]
  >([]);
  const [currentDay, setCurrentDay] = useState('');

  useEffect(() => {
    // This ensures the code runs only on the client, avoiding hydration mismatch
    const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    setCurrentDay(day);

    if (user?.facultyId) {
      const weeklySchedule = getWeekScheduleForRole(user.facultyId, 'faculty');
      const groupedByDay = daysOfWeek.map((day) => ({
        day,
        classes: weeklySchedule
          .filter((s: any) => s.dayOfWeek === day)
          .sort((a: any, b: any) => a.startTime.localeCompare(b.startTime)),
      }));
      setScheduleByDay(groupedByDay);
    }
  }, [user]);

  return (
    <DashboardLayout title="My Schedule" allowedRoles={['faculty']} showBackButton>
      <div className="space-y-6">
        {scheduleByDay.map(({ day, classes }) =>
          classes.length > 0 ? (
            <Card
              key={day}
              className={`shadow-md transition-all ${
                currentDay === day ? 'border-primary' : ''
              }`}
            >
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{day}</span>
                  {currentDay === day && <Badge variant="default">Today</Badge>}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[120px]">Time</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Location</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {classes.map((c: any) => (
                      <TableRow key={`${day}-${c.startTime}`}>
                        <TableCell className="font-mono">{c.startTime} - {c.endTime}</TableCell>
                        <TableCell>{c.year} {c.department} ({c.section})</TableCell>
                        <TableCell>
                          <div className="font-medium">{c.subjectName}</div>
                          <div className="text-sm text-muted-foreground">
                            {c.courseCode}
                          </div>
                        </TableCell>
                        <TableCell>{c.room}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : null
        )}
        {scheduleByDay.every((d) => d.classes.length === 0) && (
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
