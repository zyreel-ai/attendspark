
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
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Mic, Camera, ArrowLeft, Loader2 } from 'lucide-react';
import BottomNavigation from '@/components/BottomNavigation';
import Link from 'next/link';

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
      if (parsedData.sessionId && parsedData.sig) {
        setIsProcessing(true);
        toast.success("QR Code detected. Verifying...");
        localStorage.setItem('qrData', data);
        // For demo purposes, we pass a placeholder audio token.
        // In a real app, this would be a real token from an ultrasonic signal.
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
        // Only request video for QR scanning
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        setHasPermissions(true);
        setMediaStream(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setHasPermissions(false);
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

    if (hasPermissions === null) {
      setupMedia();
    }
    
    if(hasPermissions) {
      animationFrameId = requestAnimationFrame(tick);
    }
    
    return () => {
      cancelAnimationFrame(animationFrameId);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [handleScan, hasPermissions]);

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Scan for Attendance</CardTitle>
        <CardDescription>
          Align the QR code inside the frame to mark your attendance.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {hasPermissions === null ? (
          <div className="flex flex-col items-center justify-center h-64 w-full max-w-sm"><PageLoadingSkeleton /></div>
        ) : hasPermissions === false ? (
          <Alert variant="destructive">
            <div className="flex items-center gap-2 mb-2">
                <Camera className="h-4 w-4" />
            </div>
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
            <p className="text-sm text-muted-foreground">Having trouble? <Link href="/student/attendance/code" className="underline">Enter code manually</Link></p>
          </div>
        )}
      </CardContent>
    </Card>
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
         <Suspense fallback={<PageLoadingSkeleton />}>
            <ScannerTab />
        </Suspense>
      </main>
      <BottomNavigation />
    </div>
  );
}
