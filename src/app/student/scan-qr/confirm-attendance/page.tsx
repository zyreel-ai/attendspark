'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { useFirestore } from '@/firebase';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { BookCopy, Clock, MapPin } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { allClassrooms } from '@/lib/classroom-data';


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


function ConfirmAttendanceComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  const [sessionDetails, setSessionDetails] = useState<AttendSmartQrData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const qrDataString = searchParams.get('data');

  useEffect(() => {
    if (!qrDataString) {
      setError('No QR data found. Please scan again.');
      setIsLoading(false);
      return;
    }

    try {
        const parsedData = JSON.parse(decodeURIComponent(qrDataString));
        
        // Basic validation
        if (parsedData?.type !== 'ATTENDSMART_QR') {
            throw new Error('This is not a valid AttendSmart QR code.');
        }

        const now = Date.now();
        if (now > parsedData.expiryTimestamp) {
            router.push('/student/scan-qr/status?result=expired');
            return;
        }

        setSessionDetails(parsedData);

      } catch (e: any) {
        setError(e.message || 'Could not read the QR code.');
        console.error("Error parsing QR data:", e);
      } finally {
        setIsLoading(false);
      }
  }, [qrDataString, router]);

  const handleMarkAttendance = async () => {
    if (!sessionDetails || !firestore || !user || !user.hallTicketNumber) {
      toast({ variant: 'destructive', title: 'Error', description: 'Cannot mark attendance. User or session is invalid.' });
      return;
    }

    setIsSubmitting(true);

    // Final expiry check
    if (Date.now() > sessionDetails.expiryTimestamp) {
        router.push('/student/scan-qr/status?result=expired');
        return;
    }

    // Geofence verification would happen here in a real app.
    // For now, we will simulate success.

    try {
        const attendanceRef = doc(firestore, `classes/${sessionDetails.sessionId}/attendance`, user.id);
        const attendanceSnap = await getDoc(attendanceRef);

        if (attendanceSnap.exists()) {
            toast({ title: 'Attendance Already Marked' });
            router.push('/student/scan-qr/status?result=success');
            return;
        }
        
        const attendanceData = {
            name: user.name,
            hallTicketNumber: user.hallTicketNumber,
            timestamp: serverTimestamp(),
        };
        
        await setDoc(attendanceRef, attendanceData);
        router.push('/student/scan-qr/status?result=success');

    } catch (error: any) {
        console.error("Attendance marking error:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not mark attendance.' });
        router.push('/student/scan-qr/status?result=error');
    } finally {
        setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <ConfirmAttendanceSkeleton />
  }

  if (error) {
    return (
        <Card className="shadow-md">
            <CardHeader>
                <CardTitle className="text-destructive">Error</CardTitle>
            </CardHeader>
            <CardContent>
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            </CardContent>
             <CardFooter>
                <Button onClick={() => router.push('/student/scan-qr')} className="w-full">
                    Scan Again
                </Button>
            </CardFooter>
        </Card>
    );
  }

  if (!sessionDetails) {
    return null; // Should be handled by error state
  }

  const classroom = allClassrooms.find(c => c.id === sessionDetails.classroomId);
  
  return (
    <Card className="w-full max-w-md mx-auto shadow-md">
        <CardHeader>
            <CardTitle>Confirm Attendance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <InfoRow icon={BookCopy} label="Subject" value={sessionDetails.subjectName} />
            <InfoRow icon={MapPin} label="Classroom" value={classroom?.name || 'N/A'} />
            <CountdownTimer expiryTimestamp={sessionDetails.expiryTimestamp} />
        </CardContent>
        <CardFooter>
            <Button className="w-full" onClick={handleMarkAttendance} disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Mark My Attendance'}
            </Button>
        </CardFooter>
    </Card>
  );
}

function CountdownTimer({ expiryTimestamp }: { expiryTimestamp: number }) {
    const [timeLeft, setTimeLeft] = useState('');

    useEffect(() => {
        const interval = setInterval(() => {
            const now = Date.now();
            const remaining = Math.max(0, expiryTimestamp - now);
            const minutes = Math.floor(remaining / 60000);
            const seconds = Math.floor((remaining % 60000) / 1000);
            setTimeLeft(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
            if (remaining === 0) {
                clearInterval(interval);
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [expiryTimestamp]);

    return <InfoRow icon={Clock} label="Time Left" value={timeLeft} />;
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType, label: string, value: string }) {
    return (
        <div className="flex items-start">
            <Icon className="h-5 w-5 text-muted-foreground mr-3 mt-0.5"/>
            <div className="flex flex-col">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="font-semibold">{value}</span>
            </div>
        </div>
    )
}

function ConfirmAttendanceSkeleton() {
    return (
        <Card className="w-full max-w-md mx-auto shadow-md">
            <CardHeader>
                <Skeleton className="h-8 w-48" />
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex gap-3"><Skeleton className="h-6 w-6 rounded-full" /><Skeleton className="h-6 w-3/4" /></div>
                <div className="flex gap-3"><Skeleton className="h-6 w-6 rounded-full" /><Skeleton className="h-6 w-1/2" /></div>
                <div className="flex gap-3"><Skeleton className="h-6 w-6 rounded-full" /><Skeleton className="h-6 w-2/3" /></div>
            </CardContent>
            <CardFooter>
                <Skeleton className="h-10 w-full" />
            </CardFooter>
        </Card>
    );
}


export default function ConfirmAttendancePage() {
    return (
      <DashboardLayout title="Confirm Attendance" allowedRoles={['student']} showBackButton>
         <Suspense fallback={<ConfirmAttendanceSkeleton />}>
           <ConfirmAttendanceComponent />
         </Suspense>
      </DashboardLayout>
    );
  }
  
