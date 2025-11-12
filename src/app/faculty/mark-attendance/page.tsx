'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useUser } from '@/firebase/auth/use-user';
import { useState, Suspense } from 'react';
import QRCode from 'qrcode.react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, serverTimestamp, query, doc, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import type { WithId } from '@/firebase';
import { useSearchParams } from 'next/navigation';
import { allClassrooms } from '@/lib/classroom-data';
import { masterSchedule } from '@/lib/schedule-data';
import { Skeleton } from '@/components/ui/skeleton';

type AttendanceRecord = {
  name: string;
  hallTicketNumber: string;
  timestamp: any;
};

interface AttendSmartQrData {
    type: 'ATTENDSMART_QR';
    sessionId: string;
    facultyId: string;
    subjectName: string;
    courseCode: string;
    classroomId: string;
    generationTimestamp: number;
    expiryTimestamp: number;
    geofence: {
        latitude: number;
        longitude: number;
        radius: number;
    };
}


function MarkAttendanceComponent() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const classId = searchParams.get('classId');

  const [qrCodeValue, setQrCodeValue] = useState<string | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateQrCode = async () => {
    if (!user || !firestore || !classId || !user.facultyId) {
        toast({ variant: 'destructive', title: 'Error', description: 'User or class information is missing.' });
        return;
    }
    
    const classDetails = masterSchedule.find(c => c.id === classId);
    if (!classDetails) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not find details for this class.' });
        return;
    }

    const classroomDetails = allClassrooms.find(c => c.id === classDetails.room);
    if (!classroomDetails) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not find classroom information.' });
        return;
    }

    setIsGenerating(true);
    
    try {
      const sessionDocRef = await addDoc(collection(firestore, 'classes'), {
        facultyId: user.id,
        subjectName: classDetails.subjectName,
        department: classDetails.department,
        year: classDetails.year,
        section: classDetails.section,
        createdAt: serverTimestamp(),
      });

      const now = Date.now();
      const expiry = now + 15 * 60 * 1000; // 15 minutes from now

      const qrData: AttendSmartQrData = {
        type: 'ATTENDSMART_QR',
        sessionId: sessionDocRef.id,
        facultyId: user.facultyId,
        subjectName: classDetails.subjectName,
        courseCode: classDetails.courseCode,
        classroomId: classroomDetails.id,
        generationTimestamp: now,
        expiryTimestamp: expiry,
        geofence: {
            latitude: classroomDetails.latitude,
            longitude: classroomDetails.longitude,
            radius: classroomDetails.radius,
        }
      };
      
      setActiveSessionId(sessionDocRef.id);
      setQrCodeValue(JSON.stringify(qrData));

      toast({
        title: 'QR Code Generated',
        description: 'Students can now scan this code to mark their attendance.',
      });

    } catch (error) {
        console.error("Error generating QR code session:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not create attendance session."
        })
    } finally {
        setIsGenerating(false);
    }
  };
  
  const attendanceQuery = useMemoFirebase(() => {
    if (!firestore || !activeSessionId) return null;
    return query(collection(firestore, `classes/${activeSessionId}/attendance`));
  }, [firestore, activeSessionId]);
  
  const { data: attendanceList, isLoading } = useCollection<AttendanceRecord>(attendanceQuery);


  return (
    <div className="mt-6 grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Generate Attendance QR</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={generateQrCode} disabled={!!qrCodeValue || isGenerating} className="w-full">
            {isGenerating ? 'Generating...' : qrCodeValue ? 'Session Active' : 'Generate QR Code'}
          </Button>
        </CardContent>
      </Card>

      {qrCodeValue && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Scan QR Code</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center p-8">
              <div className="rounded-lg border bg-white p-4">
                <QRCode value={qrCodeValue} size={256} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Live Attendance ({attendanceList?.length || 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading && <p>Loading attendance...</p>}
              {!isLoading && attendanceList && attendanceList.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No students have marked their attendance yet.
                </p>
              )}
              {attendanceList && attendanceList.length > 0 && (
                <ul className="space-y-2">
                  {attendanceList.map((student: WithId<AttendanceRecord>) => (
                    <li
                      key={student.id}
                      className="flex items-center justify-between border-b p-2 text-sm"
                    >
                      <span>{student.name}</span>
                      <span className="text-muted-foreground">
                        {student.hallTicketNumber}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}


function MarkAttendanceSkeleton() {
    return (
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-48" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
}

export default function MarkAttendancePage() {
    return (
        <DashboardLayout title="Mark Attendance" allowedRoles={['faculty']} showBackButton>
            <Suspense fallback={<MarkAttendanceSkeleton />}>
                <MarkAttendanceComponent />
            </Suspense>
        </DashboardLayout>
    )
}
