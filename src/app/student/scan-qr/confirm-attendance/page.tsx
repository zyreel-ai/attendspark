'use client';

import { Suspense } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Clock, MapPin, Tag, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type AttendSmartQrData } from '@/app/faculty/mark-attendance/page';

function ConfirmAttendanceComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [qrData, setQrData] = useState<AttendSmartQrData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const qrDataString = searchParams.get('qrData');
    if (!qrDataString) {
      setError('No QR data found. Please scan again.');
      return;
    }

    try {
      const parsedData: AttendSmartQrData = JSON.parse(qrDataString);
      if (parsedData.type !== 'ATTENDSPARK_QR') {
        throw new Error('Invalid QR code type.');
      }

      setQrData(parsedData);
      
      const checkExpiry = () => {
        if (Date.now() > parsedData.expiryTimestamp) {
          setIsExpired(true);
        }
      };

      checkExpiry();
      const interval = setInterval(checkExpiry, 1000);

      return () => clearInterval(interval);

    } catch (e) {
      console.error("Failed to parse QR data:", e);
      setError('Invalid or corrupted QR code. Please scan a valid code.');
    }
  }, [searchParams]);

  const handleMarkAttendance = () => {
    // Final check before "API call"
    if (!qrData || Date.now() > qrData.expiryTimestamp) {
        router.push(`/student/scan-qr/status?result=expired`);
        return;
    }
    
    // Simulate API call and geofence check
    console.log("Simulating attendance marking for session:", qrData.sessionId);
    
    // On success:
    router.push(`/student/scan-qr/status?result=success`);
  };

  if (error) {
    return (
        <Card>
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

  if (!qrData) {
    return <Card><CardContent className="pt-6"><p>Loading QR details...</p></CardContent></Card>
  }
  
  const generationTime = new Date(qrData.generationTimestamp).toLocaleTimeString();
  const expiryTime = new Date(qrData.expiryTimestamp).toLocaleTimeString();

  return (
    <Card className="w-full max-w-md mx-auto">
        <CardHeader>
            <CardTitle>Confirm Attendance</CardTitle>
            <CardDescription>
                Please verify the session details before confirming your presence.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <InfoRow icon={Tag} label="Subject" value={qrData.subjectName} />
            <InfoRow icon={User} label="Faculty" value={qrData.facultyName} />
            <InfoRow icon={MapPin} label="Classroom" value={qrData.classroom} />
            <InfoRow icon={Clock} label="Session Time" value={`${generationTime} - ${expiryTime}`} />
            {isExpired && (
                 <Alert variant="destructive">
                    <AlertDescription>This QR Code has expired.</AlertDescription>
                 </Alert>
            )}
        </CardContent>
        <CardFooter>
            <Button className="w-full" onClick={handleMarkAttendance} disabled={isExpired}>
                Mark My Attendance
            </Button>
        </CardFooter>
    </Card>
  );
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


export default function ConfirmAttendancePage() {
    return (
      <DashboardLayout title="Confirm Attendance" allowedRoles={['student']} showBackButton>
         <Suspense fallback={<p>Loading...</p>}>
           <ConfirmAttendanceComponent />
         </Suspense>
      </DashboardLayout>
    );
  }
  
