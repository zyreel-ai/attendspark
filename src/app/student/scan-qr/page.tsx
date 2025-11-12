'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import jsQR from 'jsqr';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { QrCode, List, BarChart, ToggleRight } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export default function ScanQrPage() {
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [useGeofence, setUseGeofence] = useState(true);
  
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  const handleScanSuccess = useCallback((qrCodeValue: string) => {
    if (isProcessing) return;
    setIsProcessing(true);

    if (videoRef.current && videoRef.current.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
    }

    try {
        JSON.parse(qrCodeValue); // Quick validation to see if it's a JSON string
        // The student is redirected to the Confirm Attendance screen, 
        // with the entire JSON data passed securely as a URL parameter.
        router.push(`/student/scan-qr/confirm-attendance?data=${encodeURIComponent(qrCodeValue)}`);

    } catch (error) {
        toast({ variant: "destructive", title: "Invalid QR Code", description: "This is not a valid AttendSmart QR code." });
        setIsProcessing(false); // Allow rescanning on error
    }
  }, [isProcessing, router, toast]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    const getCameraPermission = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
      }
    };

    if (useGeofence) {
        getCameraPermission();
    } else {
        // Cleanup when geofence is turned off
        if (videoRef.current && videoRef.current.srcObject) {
            (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
        setHasCameraPermission(null);
    }

    return () => {
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [useGeofence]);

  useEffect(() => {
    let animationFrameId: number;

    const tick = () => {
      if (videoRef.current?.readyState === videoRef.current?.HAVE_ENOUGH_DATA && canvasRef.current && !isProcessing) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        
        if (ctx) {
          canvas.height = video.videoHeight;
          canvas.width = video.videoWidth;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert",
          });

          if (code && code.data) {
            handleScanSuccess(code.data);
          } else {
            animationFrameId = requestAnimationFrame(tick);
          }
        }
      } else {
        animationFrameId = requestAnimationFrame(tick);
      }
    };

    if (hasCameraPermission && !isProcessing) {
        animationFrameId = requestAnimationFrame(tick);
    } 

    return () => {
        if(animationFrameId) {
            cancelAnimationFrame(animationFrameId);
        }
    };
  }, [hasCameraPermission, isProcessing, handleScanSuccess]);


  return (
    <DashboardLayout title="Attendance Portal" allowedRoles={['student']} showBackButton>
      <Tabs defaultValue="scanner" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="scanner"><QrCode className="mr-2 h-4 w-4" />Scanner</TabsTrigger>
          <TabsTrigger value="log"><List className="mr-2 h-4 w-4"/>Log</TabsTrigger>
          <TabsTrigger value="stats"><BarChart className="mr-2 h-4 w-4"/>Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="scanner">
            <div className="flex items-center space-x-2 p-4 justify-center">
                <ToggleRight className="h-5 w-5 text-muted-foreground" />
                <Label htmlFor="geofence-switch">Geofence</Label>
                <Switch 
                    id="geofence-switch" 
                    checked={useGeofence}
                    onCheckedChange={setUseGeofence}
                />
            </div>
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>QR Scanner</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center space-y-4 p-4 md:p-8">
               <div className="w-full max-w-sm aspect-square bg-muted rounded-lg flex items-center justify-center overflow-hidden relative">
                 { useGeofence ? (
                    <>
                        <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
                        <canvas ref={canvasRef} className="hidden" />

                        {hasCameraPermission === false && (
                            <Alert variant="destructive" className="m-4">
                                <AlertTitle>Camera Access Denied</AlertTitle>
                                <AlertDescription>Please enable camera permissions in your browser settings to use the scanner.</AlertDescription>
                            </Alert>
                        )}
                         {hasCameraPermission === null && (
                            <div className="flex items-center justify-center h-full text-muted-foreground">
                                <p>Requesting camera permission...</p>
                            </div>
                        )}
                    </>
                 ) : (
                    <Alert className="m-4">
                        <AlertTitle>Geofence Disabled</AlertTitle>
                        <AlertDescription>Please enable Geofence to use the QR scanner for attendance.</AlertDescription>
                    </Alert>
                 )}
                 {isProcessing && (
                     <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <p className="text-white text-lg">Processing...</p>
                    </div>
                 )}
               </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="log">
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>Attendance Log</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-center text-muted-foreground p-8">
                <p>Your recent attendance will be shown here.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="stats">
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>Attendance Statistics</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center p-8">
                <div className="text-muted-foreground">
                    <p>Your attendance statistics will be shown here.</p>
                </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
