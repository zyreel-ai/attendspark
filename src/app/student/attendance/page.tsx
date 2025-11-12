'use client';
import { useState, useRef, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import jsQR from 'jsqr';

import { useGeofence } from '@/context/GeofenceContext';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Header } from '@/components/Header';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = ['#4CAF50', '#F44336'];

function ScannerTab() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { isGeofenceEnabled } = useGeofence();
  const router = useRouter();

  useEffect(() => {
    if (!isGeofenceEnabled) {
      if (videoRef.current && videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream)
          .getTracks()
          .forEach((track) => track.stop());
        videoRef.current.srcObject = null;
      }
      return;
    }

    async function setupCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setError(
          'Camera access denied. Please enable camera permissions in your browser settings.'
        );
      }
    }

    setupCamera();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream)
          .getTracks()
          .forEach((track) => track.stop());
      }
    };
  }, [isGeofenceEnabled]);

  useEffect(() => {
    if (!isGeofenceEnabled || !videoRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return;

    const tick = () => {
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.height = video.videoHeight;
        canvas.width = video.videoWidth;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height
        );
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });

        if (code) {
          try {
            const data = JSON.parse(code.data);
            if (data.sessionId) {
              setScanResult(code.data);
              localStorage.setItem('qrData', code.data);
              router.push('/student/attendance/confirm');
            } else {
              setError('Invalid QR code format.');
            }
          } catch (e) {
            setError('Scanned QR code is not valid JSON.');
          }
        }
      }
      if (!scanResult) {
        requestAnimationFrame(tick);
      }
    };

    const timer = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(timer);
  }, [isGeofenceEnabled, router, scanResult]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>QR Code Scanner</CardTitle>
        <CardDescription>
          Point your camera at the QR code presented by the faculty.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {!isGeofenceEnabled ? (
          <div className="text-center text-red-500">
            Geofence is disabled. Please enable it in the header to use the
            scanner.
          </div>
        ) : error ? (
          <div className="text-center text-red-500">{error}</div>
        ) : (
          <div className="relative h-64 w-full max-w-sm overflow-hidden rounded-md border">
            <video
              ref={videoRef}
              playsInline
              autoPlay
              muted
              className="h-full w-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
            <div className="absolute inset-0 border-[20px] border-black/20" />
            <div className="absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-white" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function LogTab() {
  const firestore = useFirestore();
  const { user } = useUser();
  const attendanceQuery = useMemo(() => {
    if (!user || !firestore) return null;
    return query(
        collection(firestore, 'attendance'),
        where('studentId', '==', user.uid),
        orderBy('markedAt', 'desc')
    );
  }, [user, firestore]);

  const { data: logs, isLoading } = useCollection(attendanceQuery);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Attendance Log</CardTitle>
        <CardDescription>Your past attendance records.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading && (
            <div className="space-y-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
            </div>
        )}
        <div className="space-y-4">
          {logs && logs.length > 0 ? (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex justify-between items-center p-3 border rounded-md"
              >
                <div>
                  <p className="font-semibold">{log.classSession?.subject || 'Class'}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(log.markedAt?.toDate()).toLocaleString()}
                  </p>
                </div>
                <span
                  className={`font-bold text-sm px-2 py-1 rounded-full ${
                    log.status === 'present'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {log.status.toUpperCase()}
                </span>
              </div>
            ))
          ) : (
            !isLoading && <p className="text-muted-foreground text-center">No attendance records found.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function StatsTab() {
  const firestore = useFirestore();
  const { user } = useUser();
  const attendanceQuery = useMemo(() => {
    if (!user || !firestore) return null;
    return query(
        collection(firestore, 'attendance'),
        where('studentId', '==', user.uid)
    );
  }, [user, firestore]);
  const { data: records, isLoading } = useCollection(attendanceQuery);

  const stats = useMemo(() => {
    if (!records) return { present: 0, absent: 0, percentage: 0, total: 0 };
    const present = records.filter(r => r.status === 'present').length;
    const total = records.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent: total - present, percentage, total };
  }, [records]);

  const chartData = [
    { name: 'Present', value: stats.present },
    { name: 'Absent', value: stats.absent },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Attendance Statistics</CardTitle>
        <CardDescription>A summary of your attendance.</CardDescription>
      </CardHeader>
      <CardContent className="text-center">
         {isLoading ? (
            <div className="flex flex-col items-center">
                <Skeleton className="h-48 w-48 rounded-full" />
                <Skeleton className="h-10 w-32 mt-4" />
            </div>
         ) : (
             <>
                 <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        >
                        {chartData.map((entry, index) => (
                            <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                            />
                        ))}
                        </Pie>
                        <Tooltip />
                    </PieChart>
                    </ResponsiveContainer>
                </div>
                <div className="text-4xl font-bold mt-4">{stats.percentage}%</div>
                <p className="text-muted-foreground">Overall Attendance</p>
                <p className="text-sm text-muted-foreground">({stats.present} / {stats.total} classes)</p>
             </>
         )}
      </CardContent>
    </Card>
  );
}

export default function AttendancePage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col animate-fadeIn">
      <Header />
      <main className="flex-1 p-4 sm:p-6">
        <Tabs defaultValue="scanner" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="scanner">Scanner</TabsTrigger>
            <TabsTrigger value="log">Log</TabsTrigger>
            <TabsTrigger value="stats">Stats</TabsTrigger>
          </TabsList>
          <TabsContent value="scanner" className="animate-slideUpAndFade">
            <ScannerTab />
          </TabsContent>
          <TabsContent value="log" className="animate-slideUpAndFade">
            <LogTab />
          </TabsContent>
          <TabsContent value="stats" className="animate-slideUpAndFade">
            <StatsTab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
