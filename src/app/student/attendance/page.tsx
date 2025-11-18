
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
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Mic, Camera, ArrowLeft, Loader2 } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';

const COLORS = ['#4CAF50', '#F44336'];

const mockUser = {
  uid: 'mock_student_id',
  displayName: 'Student',
  role: 'student' as const,
};

function PageLoadingSkeleton() {
    return (
        <div className="flex flex-col items-center justify-center h-full pt-10">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
                <p className="text-muted-foreground">Loading...</p>
            </div>
        </div>
    )
}

const AudioVisualizer = ({ stream }: { stream: MediaStream | null }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!stream || !canvasRef.current) return;

        let animationFrameId: number;
        const audioContext = new AudioContext();
        const analyser = audioContext.createAnalyser();
        try {
            const source = audioContext.createMediaStreamSource(stream);
            source.connect(analyser);

            analyser.fftSize = 256;
            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);
            const canvas = canvasRef.current;
            const canvasCtx = canvas.getContext('2d');

            const draw = () => {
                animationFrameId = requestAnimationFrame(draw);
                analyser.getByteFrequencyData(dataArray);

                if (!canvasCtx) return;
                canvasCtx.fillStyle = 'hsl(var(--background))';
                canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

                const barWidth = (canvas.width / bufferLength) * 2.5;
                let barHeight;
                let x = 0;

                for (let i = 0; i < bufferLength; i++) {
                    barHeight = dataArray[i] / 2.5;
                    canvasCtx.fillStyle = `hsl(var(--primary))`;
                    canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
                    x += barWidth + 1;
                }
            };

            draw();
        } catch(e) {
            console.error("Error setting up audio visualizer", e);
        }

        return () => {
            cancelAnimationFrame(animationFrameId);
            if(audioContext.state !== 'closed') {
                audioContext.close();
            }
        };
    }, [stream]);

    return <canvas ref={canvasRef} width="150" height="40" className="rounded-md" />;
};


function ScannerTab() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasPermissions, setHasPermissions] = useState<boolean | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const router = useRouter();

  const handleScan = useCallback((data: string) => {
    if (isProcessing) return;
    
    try {
      const parsedData = JSON.parse(data);
      if (parsedData.sessionId && parsedData.expiryTimestamp) {
        setIsProcessing(true);
        toast.success("QR Code detected. Verifying...");
        localStorage.setItem('qrData', data);
        localStorage.setItem('audioToken', `ultrasonic_payload_for_${parsedData.sessionId}`);
        router.push('/student/attendance/confirm');
      } else {
         toast.error("Invalid QR code format.", { duration: 2000 });
      }
    } catch (e) {
      // Ignore errors, not a valid app QR code
    }
  }, [router, isProcessing]);

  useEffect(() => {
    let animationFrameId: number;
    let stream: MediaStream | null = null;
    
    const setupMedia = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: true });
        setHasPermissions(true);
        setMediaStream(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setHasPermissions(false);
        console.error("Camera or Mic permission denied:", err);
      }
    };
    
    const tick = () => {
      if (isProcessing) return;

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
            if (code && code.data) {
              handleScan(code.data);
            }
          }
        }
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    setupMedia();
    
    if(hasPermissions !== false) {
      animationFrameId = requestAnimationFrame(tick);
    }
    
    return () => {
      cancelAnimationFrame(animationFrameId);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [handleScan, hasPermissions, isProcessing]);

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Scan for Attendance</CardTitle>
        <CardDescription>
          Align the QR code in the frame. Ensure your device can hear the ultrasonic signal from the speaker.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {hasPermissions === null ? (
          <div className="flex flex-col items-center justify-center h-64 w-full max-w-sm"><PageLoadingSkeleton /></div>
        ) : hasPermissions === false ? (
          <Alert variant="destructive">
            <div className="flex items-center gap-2 mb-2">
                <Camera className="h-4 w-4" /> <Mic className="h-4 w-4" />
            </div>
            <AlertTitle>Permissions Required</AlertTitle>
            <AlertDescription>Please enable camera and microphone access in your browser settings to mark attendance.</AlertDescription>
          </Alert>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="relative h-64 w-full max-w-sm overflow-hidden rounded-md border bg-black">
                <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className="h-full w-full object-cover"
                />
                <canvas ref={canvasRef} className="hidden" />
                <div className="absolute inset-0 z-10" style={{ boxShadow: 'inset 0 0 0 500px rgba(0,0,0,0.4)' }}></div>
                <div className="absolute left-1/2 top-1/2 h-3/4 w-3/4 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-white/80" />
            </div>
             <div className="flex items-center gap-4 p-2 rounded-lg bg-muted">
                <AudioVisualizer stream={mediaStream} />
                <div className="text-sm text-muted-foreground animate-pulse">Listening...</div>
            </div>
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
    } else {
        toast.error("Please enter a valid 6-digit code.")
    }
  }

  return (
     <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Manual Code Entry</CardTitle>
        <CardDescription>
          If you can't scan the QR, enter the 6-digit code from your faculty.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <div className="flex w-full max-w-sm items-center space-x-2">
            <Input 
                type="tel"
                placeholder="123456" 
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className="text-center text-2xl tracking-[0.5em] h-12"
                disabled={isLoading}
                onKeyDown={(e) => {if(e.key === 'Enter') handleCodeSubmit()}}
            />
        </div>
        <Button onClick={handleCodeSubmit} disabled={code.length !== 6 || isLoading} className="w-full max-w-sm">
            {isLoading ? "Verifying..." : "Submit Code"}
        </Button>
      </CardContent>
    </Card>
  )
}

function StatsTab() {
  const firestore = useFirestore();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
      setIsClient(true);
  }, []);

  const attendanceQuery = useMemo(() => {
    if (!firestore) return null;
    return query(
        collection(firestore, 'attendance'),
        where('studentId', '==', mockUser.uid)
    );
  }, [firestore]);
  const { data: records, isLoading } = useCollection(attendanceQuery);

  const stats = useMemo(() => {
    if (!records) return { present: 0, absent: 0, percentage: 0, total: 0 };
    const isPresentStatus = (status: string) => status === 'present' || status === 'accepted';
    const isCountableStatus = (status: string) => isPresentStatus(status) || status === 'absent' || status === 'rejected';

    const consideredRecords = records.filter(r => isCountableStatus(r.status));
    const present = consideredRecords.filter(r => isPresentStatus(r.status)).length;
    const total = consideredRecords.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent: total - present, percentage, total };
  }, [records]);

  const chartData = [
    { name: 'Present', value: stats.present },
    { name: 'Absent', value: stats.absent },
  ].filter(d => d.value > 0);

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Attendance Statistics</CardTitle>
        <CardDescription>A summary of your attendance record across all classes.</CardDescription>
      </CardHeader>
      <CardContent className="text-center">
         {isLoading || !isClient ? (
            <div className="flex flex-col items-center pt-4">
                <Skeleton className="h-48 w-48 rounded-full" />
                <Skeleton className="h-10 w-32 mt-6" />
                <Skeleton className="h-4 w-48 mt-2" />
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
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="scanner">Scanner</TabsTrigger>
            <TabsTrigger value="code">Code Entry</TabsTrigger>
            <TabsTrigger value="stats">My Stats</TabsTrigger>
          </TabsList>
          <TabsContent value="scanner" className="mt-4 animate-fadeIn">
            <ScannerTab />
          </TabsContent>
           <TabsContent value="code" className="mt-4 animate-fadeIn">
            <CodeEntryTab />
          </TabsContent>
          <TabsContent value="stats" className="mt-4 animate-fadeIn">
            <StatsTab />
          </TabsContent>
        </Tabs>
  )
}

export default function AttendancePage() {
  const router = useRouter();

  return (
    <div className="flex min-h-screen w-full flex-col">
      <main className="flex-1 p-4 pb-20 animate-fadeIn">
        <Button variant="outline" size="sm" onClick={() => router.push('/student/dashboard')} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
        </Button>
         <Suspense fallback={<PageLoadingSkeleton />}>
            <AttendancePageContent />
        </Suspense>
      </main>
      <BottomNavigation />
    </div>
  );
}
