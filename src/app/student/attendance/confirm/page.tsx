'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser, useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useGeofence } from '@/context/GeofenceContext';

// Haversine distance formula
function getDistance(lat1:number, lon1:number, lat2:number, lon2:number) {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI/180; // φ, λ in radians
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // in metres
}


export default function ConfirmAttendancePage() {
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { location, error: locationError } = useGeofence();

  const [qrData, setQrData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const data = localStorage.getItem('qrData');
    if (data) {
      setQrData(JSON.parse(data));
    } else {
      router.push('/student/dashboard');
    }
  }, [router]);
  
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  const handleConfirm = async () => {
    setIsLoading(true);
    setError(null);

    if (!qrData || !user) {
      setError("Missing required data. Please try again.");
      setIsLoading(false);
      return;
    }
    
    // 1. Time check
    const now = new Date();
    const expiresAt = new Date(qrData.expiresAt);
    if (now > expiresAt) {
      localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: 'QR Code has expired.' }));
      router.push('/student/attendance/status');
      return;
    }

    // 2. Geofence check (only if location data is in QR and location is available)
    if (qrData.latitude && qrData.longitude && qrData.radius) {
        if (!location) {
             setError("Could not determine your location. Please ensure location services are enabled.");
             setIsLoading(false);
             return;
        }
        const distance = getDistance(location.latitude, location.longitude, qrData.latitude, qrData.longitude);
        if (distance > qrData.radius) {
          localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: 'You are not within the classroom geofence.' }));
          router.push('/student/attendance/status');
          return;
        }
    }


    // 3. Record attendance in Firestore
    try {
      const attendanceColRef = collection(firestore, 'attendance');
      const attendanceRecord = {
        studentId: user.uid,
        sessionId: qrData.sessionId,
        classSession: qrData, // Storing the whole QR data for context
        markedAt: serverTimestamp(),
        status: 'present'
      };
      
      addDocumentNonBlocking(attendanceColRef, attendanceRecord);

      localStorage.setItem('attendanceStatus', JSON.stringify({ success: true, message: `Attendance Marked for ${qrData.subject}!` }));
      router.push('/student/attendance/status');

    } catch (e: any) {
      console.error("Error writing document: ", e);
      localStorage.setItem('attendanceStatus', JSON.stringify({ success: false, message: e.message || 'Failed to record attendance.' }));
      router.push('/student/attendance/status');
    } finally {
        localStorage.removeItem('qrData');
    }
  };
  
  if (isUserLoading || !user || !qrData) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Confirm Attendance</CardTitle>
          <CardDescription>
            Please review the session details before confirming your attendance.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md border p-4">
            <p><span className="font-semibold">Class:</span> {qrData.subject} ({qrData.courseCode})</p>
            <p><span className="font-semibold">Faculty:</span> {qrData.facultyName}</p>
             {qrData.locationName && <p><span className="font-semibold">Location:</span> {qrData.locationName}</p>}
          </div>
          {locationError && <p className="text-sm text-red-500">{locationError}</p>}
          {error && <p className="text-sm text-red-500">{error}</p>}
        </CardContent>
        <CardFooter>
          <Button onClick={handleConfirm} className="w-full" disabled={isLoading || (!!qrData.radius && !!locationError)}>
            {isLoading ? 'Marking...' : 'Mark My Attendance'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
