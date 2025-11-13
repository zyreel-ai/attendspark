'use client';
import { useState, useRef, useEffect, useMemo, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import jsQR from 'jsqr';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Header from '@/components/Header';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import BottomNavigation from '@/components/BottomNavigation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const COLORS = ['#4CAF50', '#F44336'];


function PageLoadingSkeleton() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-full animate-spin" />
                <p>Loading...</p>
            </div>
        </div>
    )
}

function ScannerTab() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const router = useRouter();

  const handleScan = useCallback((data: string) => {
    if (isProcessing) return; // Prevent multiple scans
    setIsProcessing(true);
    try {
      const parsedData = JSON.parse(data);
      if (parsedData.sessionId && parsedData.expiryTimestamp) {
        localStorage.setItem('qrData', data);
        router.push('/student/attendance/confirm');
      } else {
        throw new Error("Invalid QR code content");
      }
    } catch (e) {
      alert("Invalid or unreadable QR code. Please try again.");
      setIsProcessing(false); // Reset processing state on error
    }
  }, [router, isProcessing]);

  useEffect(() => {
    let animationFrameId: number;
    let stream: MediaStream | null = null;
    
    const setupCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setHasCameraPermission(false);
        console.error("Camera permission denied:", err);
      }
    };
    
    const tick = () => {
      if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        const canvas = canvasRef.current;
        const video = videoRef.current;
        if (canvas && video) {
          const context = canvas.getContext('2d', { willReadFrequently: true });
          if (context) {
            canvas.height = video.videoHeight;
            canvas.width = video.videoWidth;
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (code) {
              handleScan(code.data);
            }
          }
        }
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    setupCamera();
    animationFrameId = requestAnimationFrame(tick);
    
    return () => {
      cancelAnimationFrame(animationFrameId);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [handleScan]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>QR Code Scanner</CardTitle>
        <CardDescription>
          Point your camera at the QR code presented by the faculty.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {hasCameraPermission === null ? (
          <div className="flex flex-col items-center justify-center h-64 w-full max-w-sm"><PageLoadingSkeleton /></div>
        ) : hasCameraPermission === false ? (
          <Alert variant="destructive">
            <AlertTitle>Camera Access Required</AlertTitle>
            <AlertDescription>Please enable camera permissions in your browser settings to use the scanner.</AlertDescription>
          </Alert>
        ) : (
          <div className="relative h-64 w-full max-w-sm overflow-hidden rounded-md border bg-black">
            <video
              ref={videoRef}
              playsInline
              autoPlay
              muted
              className="h-full w-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
            <div className="absolute inset-0 z-10" style={{
                clipPath: 'polygon(evenodd, 0% 0%, 0% 100%, 20% 100%, 20% 20%, 80% 20%, 80% 80%, 20% 80%, 20% 100%, 100% 100%, 100% 0%)',
                background: 'rgba(0,0,0,0.5)'
            }}></div>
            <div className="absolute left-1/2 top-1/2 h-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-white/70" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CodeEntryTab() {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleCodeSubmit = () => {
    if(code.length === 6) {
        setIsLoading(true);
        router.push(`/student/attendance/code?code=${code}`);
    }
  }

  return (
     <Card>
      <CardHeader>
        <CardTitle>Manual Code Entry</CardTitle>
        <CardDescription>
          Enter the 6-digit code provided by your faculty.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <div className="flex w-full max-w-sm items-center space-x-2">
            <Input 
                type="number" 
                placeholder="123456" 
                value={code}
                onChange={(e) => setCode(e.target.value.slice(0, 6))}
                className="text-center text-2xl tracking-[0.5em]"
                disabled={isLoading}
            />
            <Button onClick={handleCodeSubmit} disabled={code.length !== 6 || isLoading}>
                {isLoading ? "Verifying..." : "Submit"}
            </Button>
        </div>
      </CardContent>
    </Card>
  )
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
        <div className="space-y-4 max-h-[50vh] overflow-y-auto">
          {logs && logs.length > 0 ? (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex justify-between items-center p-3 border rounded-md"
              >
                <div>
                  <p className="font-semibold">{log.classSession?.subject || 'Class'} ({log.classSession?.courseCode || 'N/A'})</p>
                  <p className="text-sm text-muted-foreground">
                    {log.markedAt ? new Date(log.markedAt?.toDate()).toLocaleString() : 'Date unavailable'}
                  </p>
                </div>
                <span
                  className={`font-bold text-sm px-3 py-1 rounded-full ${
                    log.status === 'present'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                      : log.status === 'excused' 
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                      : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                  }`}
                >
                  {log.status.toUpperCase()}
                </span>
              </div>
            ))
          ) : (
            !isLoading && <p className="text-muted-foreground text-center pt-8">No attendance records found.</p>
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
    const consideredRecords = records.filter(r => r.status === 'present' || r.status === 'absent');
    const present = consideredRecords.filter(r => r.status === 'present').length;
    const total = consideredRecords.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent: total - present, percentage, total };
  }, [records]);

  const chartData = [
    { name: 'Present', value: stats.present },
    { name: 'Absent', value: stats.absent },
  ].filter(d => d.value > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Attendance Statistics</CardTitle>
        <CardDescription>A summary of your attendance (excused absences are not included in rate).</CardDescription>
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
                <p className="text-sm text-muted-foreground">({stats.present} of {stats.total} classes attended)</p>
             </>
         )}
      </CardContent>
    </Card>
  );
}

function AttendancePageContent() {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab') || 'scanner';
  
  return (
     <Tabs defaultValue={tab} className="w-full max-w-md mx-auto">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="scanner">Scanner</TabsTrigger>
            <TabsTrigger value="code">Code Entry</TabsTrigger>
            <TabsTrigger value="log">Log</TabsTrigger>
            <TabsTrigger value="stats">Stats</TabsTrigger>
          </TabsList>
          <TabsContent value="scanner" className="mt-4 animate-slideUpAndFade">
            <ScannerTab />
          </TabsContent>
           <TabsContent value="code" className="mt-4 animate-slideUpAndFade">
            <CodeEntryTab />
          </TabsContent>
          <TabsContent value="log" className="mt-4 animate-slideUpAndFade">
            <LogTab />
          </TabsContent>
          <TabsContent value="stats" className="mt-4 animate-slideUpAndFade">
            <StatsTab />
          </TabsContent>
        </Tabs>
  )
}

export default function AttendancePage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user) {
    return <PageLoadingSkeleton />;
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex-1 p-4 pb-20 animate-fadeIn">
         <Suspense fallback={<PageLoadingSkeleton />}>
            <AttendancePageContent />
        </Suspense>
      </main>
       <BottomNavigation />
    </div>
  );
}
