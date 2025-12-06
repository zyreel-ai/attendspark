
'use client';
import { useState, useRef, useEffect, useCallback, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import jsQR from 'jsqr';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Camera, ArrowLeft, Loader2, Mic, FileInput } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import { UltrasonicReceiver } from '@/lib/ultrasonic';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';

function PageLoadingSkeleton() {
    return (
        <div className="flex flex-col items-center justify-center h-full pt-10">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
                <p className="text-muted-foreground">Loading Scanner...</p>
            </div>
        </div>
    )
}

function CodeTab() {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 6) {
        toast.warning("Please enter a valid 6-character code.");
        return;
    }
    setIsLoading(true);
    router.push(`/student/attendance/code?code=${code.toUpperCase()}`);
  }

  return (
    <div className="flex flex-col items-center gap-4 pt-4 animate-slideUpAndFade">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        <Input
          type="text"
          placeholder="ENTER CODE"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="text-center text-lg h-12 tracking-widest"
          maxLength={6}
          disabled={isLoading}
        />
        <Button type="submit" className="w-full" disabled={isLoading || code.length < 6}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          Verify Code
        </Button>
      </form>
    </div>
  )
}


function ScannerTab() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const receiverRef = useRef<UltrasonicReceiver | null>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUltrasonicListening, setIsUltrasonicListening] = useState(false);
  const router = useRouter();

  const handleScan = useCallback((data: string) => {
    if (isProcessing) return;
    
    try {
      const parsedData = JSON.parse(data);
      if (parsedData.sessionId && parsedData.sig) {
        setIsProcessing(true);
        toast.success("QR Code detected. Verifying...");
        localStorage.setItem('qrData', data);
        
        // If ultrasonic wasn't used, store a specific placeholder.
        if (!localStorage.getItem('audioToken')) {
            localStorage.setItem('audioToken', `qr_only_scan_${parsedData.sessionId}`);
        }

        router.push('/student/attendance/confirm');
      } else {
         toast.error("Invalid QR code format.", { duration: 2000 });
      }
    } catch (e) {
      // Ignore errors if it's not a valid JSON QR code
    }
  }, [router, isProcessing]);
  
  const handleReceivedAudioToken = useCallback((token: string) => {
      localStorage.setItem('audioToken', token);
      setIsUltrasonicListening(false); // Turn off after successful reception
  }, []);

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
            if (code && code.data) {
              handleScan(code.data);
            }
          }
        }
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    // Initialize camera and ultrasonic receiver
    const initializeSystems = async () => {
        await setupCamera();
        
        // Start listening for ultrasonic token
        localStorage.removeItem('audioToken'); // Clear any stale token
        receiverRef.current = new UltrasonicReceiver(handleReceivedAudioToken);
        try {
            await receiverRef.current.startListening();
            setIsUltrasonicListening(true);
        } catch {
            setIsUltrasonicListening(false);
        }
    };
    
    if (hasCameraPermission === null) {
      initializeSystems();
    }
    
    if(hasCameraPermission) {
      animationFrameId = requestAnimationFrame(tick);
    }
    
    return () => {
      cancelAnimationFrame(animationFrameId);
      stream?.getTracks().forEach(track => track.stop());
      receiverRef.current?.stopListening();
    };
  }, [handleScan, hasCameraPermission, handleReceivedAudioToken]);

  return (
    <div className="flex flex-col items-center gap-4 pt-4 animate-slideUpAndFade">
        {hasCameraPermission === null ? (
          <div className="flex flex-col items-center justify-center h-64 w-full max-w-sm"><PageLoadingSkeleton /></div>
        ) : hasCameraPermission === false ? (
          <Alert variant="destructive">
            <Camera className="h-4 w-4" />
            <AlertTitle>Camera Permission Required</AlertTitle>
            <AlertDescription>Please enable camera access in your browser settings to scan the QR code.</AlertDescription>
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
             {isUltrasonicListening && (
                <Badge variant="secondary" className="animate-pulse">
                    <Mic className="h-3 w-3 mr-1.5" />
                    Listening for proximity signal...
                </Badge>
            )}
          </div>
        )}
      </div>
  );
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
         <Card>
            <CardHeader>
                <CardTitle>Mark Your Attendance</CardTitle>
                <CardDescription>
                Scan the QR code or enter the manual code provided by your faculty.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="scanner">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="scanner"><Camera className="w-4 h-4 mr-2"/>Scanner</TabsTrigger>
                        <TabsTrigger value="code"><FileInput className="w-4 h-4 mr-2"/>Enter Code</TabsTrigger>
                    </TabsList>
                    <TabsContent value="scanner">
                         <Suspense fallback={<PageLoadingSkeleton />}>
                            <ScannerTab />
                        </Suspense>
                    </TabsContent>
                     <TabsContent value="code">
                        <CodeTab />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
      </main>
      <BottomNavigation />
    </div>
  );
}
