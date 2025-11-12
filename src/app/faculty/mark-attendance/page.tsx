'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useUser } from '@/firebase/auth/use-user';
import { useState, useEffect } from 'react';
import QRCode from 'qrcode.react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

// Mock data for faculty courses and student rosters
const facultyData = {
  courses: [
    {
      courseCode: 'CS301',
      subjectName: 'Data Structures',
      classroom: 'B-201',
      geofence: { lat: 17.4435, lng: 78.3789, radius: 50 },
    },
    {
      courseCode: 'CS304',
      subjectName: 'Algorithms',
      classroom: 'B-202',
      geofence: { lat: 17.4436, lng: 78.379, radius: 50 },
    },
  ],
  roster: {
    CS301: [
      { id: '21A91A05J4', name: 'Koppula Anjan' },
      { id: '21A91A05K1', name: 'Sriya Reddy' },
    ],
    CS304: [
      { id: '21A91A05J4', name: 'Koppula Anjan' },
      { id: '21A91A05L2', name: 'Rohan Kumar' },
    ],
  },
};

export type AttendSmartQrData = {
  type: 'ATTENDSMART_QR';
  sessionId: string;
  facultyId: string;
  facultyName: string;
  subjectName: string;
  courseCode: string;
  classroom: string;
  generationTimestamp: number;
  expiryTimestamp: number;
  geofence: { lat: number; lng: number; radius: number };
};

export default function MarkAttendancePage() {
  const { user } = useUser();
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [qrData, setQrData] = useState<AttendSmartQrData | null>(null);
  const [sessionTimer, setSessionTimer] = useState(0);
  const [studentRoster, setStudentRoster] = useState<
    { id: string; name: string }[]
  >([]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (qrData && sessionTimer > 0) {
      interval = setInterval(() => {
        setSessionTimer((prev) => prev - 1);
      }, 1000);
    } else if (sessionTimer === 0 && qrData) {
      setQrData(null); // Invalidate QR code
    }
    return () => clearInterval(interval);
  }, [qrData, sessionTimer]);

  const handleCourseSelect = (courseCode: string) => {
    setSelectedCourse(courseCode);
    const course = facultyData.courses.find((c) => c.courseCode === courseCode);
    // @ts-ignore
    const roster = facultyData.roster[courseCode] || [];
    setStudentRoster(roster);
    setQrData(null); // Reset QR on new course selection
  };

  const generateQrCode = () => {
    if (!selectedCourse || !user) return;
    const course = facultyData.courses.find(
      (c) => c.courseCode === selectedCourse
    );
    if (!course) return;

    const generationTime = Date.now();
    const expiryTime = generationTime + 15 * 60 * 1000; // 15 minutes

    const data: AttendSmartQrData = {
      type: 'ATTENDSMART_QR',
      sessionId: `session-${generationTime}`,
      facultyId: user.id,
      facultyName: user.name,
      subjectName: course.subjectName,
      courseCode: course.courseCode,
      classroom: course.classroom,
      generationTimestamp: generationTime,
      expiryTimestamp: expiryTime,
      geofence: course.geofence,
    };
    setQrData(data);
    setSessionTimer(15 * 60);
  };
  
  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <DashboardLayout allowedRoles={['faculty']}>
      <h2 className="text-2xl font-semibold">Mark Attendance</h2>
      <p className="text-muted-foreground">
        Select a course to generate a QR code for attendance.
      </p>

      <div className="mt-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Course Selection</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 md:flex-row md:items-center">
            <Select onValueChange={handleCourseSelect}>
              <SelectTrigger className="w-full md:w-[300px]">
                <SelectValue placeholder="Select a course..." />
              </SelectTrigger>
              <SelectContent>
                {facultyData.courses.map((course) => (
                  <SelectItem key={course.courseCode} value={course.courseCode}>
                    {course.subjectName} ({course.courseCode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={generateQrCode} disabled={!selectedCourse || !!qrData}>
              Generate Attendance QR
            </Button>
          </CardContent>
        </Card>

        {qrData && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Scan QR Code to Mark Attendance</span>
                <span className="font-mono text-lg text-destructive">
                    {formatTime(sessionTimer)}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center p-8">
              <div className="rounded-lg border bg-white p-4">
                <QRCode value={JSON.stringify(qrData)} size={256} />
              </div>
              <p className="mt-4 text-center text-muted-foreground">
                This QR code is valid for 15 minutes.
                <br />
                Class: {qrData.subjectName} | Room: {qrData.classroom}
              </p>
            </CardContent>
          </Card>
        )}
        
        {selectedCourse && (
            <Card>
                <CardHeader>
                    <CardTitle>Manual Attendance Override</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="mb-4 text-sm text-muted-foreground">
                        For students unable to scan, you can manually mark them present.
                    </p>
                    <div className="space-y-2">
                        {studentRoster.map(student => (
                            <div key={student.id} className="flex items-center justify-between rounded-md border p-3">
                               <Label htmlFor={`manual-${student.id}`} className="font-medium">{student.name}</Label>
                               <Checkbox id={`manual-${student.id}`} />
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
