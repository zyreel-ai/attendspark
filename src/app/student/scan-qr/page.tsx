'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { QrCode, List, BarChart, ToggleRight, ToggleLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { studentKoppulaAnjanData } from '@/lib/profile-data';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import React, { useState, useRef, useEffect } from 'react';
import jsQR from 'jsqr';
import { useRouter } from 'next/navigation';
import { type AttendSmartQrData } from '@/app/faculty/mark-attendance/page';

export default function ScanQrPage() {
  const attendanceLog = studentKoppulaAnjanData.academics.attendanceLog.slice(0, 10);
  const attendanceStats = studentKoppulaAnjanData.academics.attendanceStats;
  const [useGeofencing, setUseGeofencing] = useState(true);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  useEffect(() => {
    const getCameraPermission = async () => {
      try {
        // Request camera permission
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
      }
    };

    getCameraPermission();

    return () => {
      // Stop camera stream when component unmounts
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    let animationFrameId: number;

    const tick = () => {
      if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA && canvasRef.current) {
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

          if (code) {
             try {
                const qrData: AttendSmartQrData = JSON.parse(code.data);
                if (qrData.type === 'ATTENDSMART_QR') {
                    // Stop the camera and animation frame
                    if (video.srcObject) {
                        (video.srcObject as MediaStream).getTracks().forEach(track => track.stop());
                    }
                    cancelAnimationFrame(animationFrameId);

                    // Redirect to confirmation page
                    const urlParams = new URLSearchParams({ qrData: JSON.stringify(qrData) });
                    router.push(`/student/scan-qr/confirm-attendance?${urlParams.toString()}`);
                } else {
                   setScanError("Invalid AttendSpark QR Code.");
                }
             } catch (e) {
                setScanError("Not a valid JSON QR code.");
             }
          }
        }
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    if (hasCameraPermission && useGeofencing) { // Only scan if permission is granted and geofencing is on
        animationFrameId = requestAnimationFrame(tick);
    } else {
        if(animationFrameId) cancelAnimationFrame(animationFrameId);
    }

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [hasCameraPermission, useGeofencing, router]);


  return (
    <DashboardLayout allowedRoles={['student']}>
      <h2 className="text-2xl font-semibold mb-4">Attendance Portal</h2>
      <Tabs defaultValue="scanner" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="scanner"><QrCode className="mr-2 h-4 w-4" />Scanner</TabsTrigger>
          <TabsTrigger value="log"><List className="mr-2 h-4 w-4"/>Log</TabsTrigger>
          <TabsTrigger value="stats"><BarChart className="mr-2 h-4 w-4"/>Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="scanner">
          <Card>
            <CardHeader>
              <CardTitle>QR Scanner</CardTitle>
              <CardDescription>Scan the QR code presented by your faculty to mark attendance.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center space-y-4 p-4 md:p-8">
               <div className="w-full max-w-sm aspect-square bg-muted rounded-lg flex items-center justify-center overflow-hidden relative">
                 <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
                 <canvas ref={canvasRef} className="hidden" />

                 {/* Overlays */}
                 {hasCameraPermission === false && (
                    <Alert variant="destructive" className="m-4">
                        <AlertTitle>Camera Access Denied</AlertTitle>
                        <AlertDescription>Please enable camera permissions in your browser settings to use the scanner.</AlertDescription>
                    </Alert>
                 )}
                 {!useGeofencing && (
                     <Alert className="m-4">
                         <AlertTitle>Geofencing Disabled</AlertTitle>
                         <AlertDescription>Please enable geofencing to start scanning for attendance.</AlertDescription>
                     </Alert>
                 )}
                 {scanError && (
                    <div className="absolute bottom-2 left-2 right-2">
                        <Alert variant="destructive">
                            <AlertDescription>{scanError}</AlertDescription>
                        </Alert>
                    </div>
                 )}
               </div>
               <div className="flex items-center space-x-2 pt-4">
                {useGeofencing ? <ToggleRight className="h-6 w-6 text-primary" /> : <ToggleLeft className="h-6 w-6 text-muted-foreground"/>}
                <Label htmlFor="geofence-switch">Geofencing Active</Label>
                <Switch id="geofence-switch" checked={useGeofencing} onCheckedChange={setUseGeofencing} />
               </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="log">
          <Card>
            <CardHeader>
              <CardTitle>Attendance Log</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {attendanceLog.map(log => (
                  <div key={log.id} className="flex justify-between items-center p-3 rounded-lg border">
                    <div>
                      <p className="font-semibold">{log.subjectName}</p>
                      <p className="text-sm text-muted-foreground">{new Date(log.date).toLocaleDateString()}</p>
                    </div>
                    <span 
                        data-status={log.status}
                        className="px-2 py-1 text-xs font-medium rounded-full data-[status=Present]:bg-green-100 data-[status=Present]:text-green-800 data-[status=Absent]:bg-red-100 data-[status=Absent]:text-red-800 dark:data-[status=Present]:bg-green-900/50 dark:data-[status=Present]:text-green-300 dark:data-[status=Absent]:bg-red-900/50 dark:data-[status=Absent]:text-red-300"
                    >
                      {log.status}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="stats">
          <Card>
            <CardHeader>
              <CardTitle>Attendance Statistics</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg text-center bg-primary/10">
                    <p className="text-2xl font-bold">{attendanceStats.overallPercentage}%</p>
                    <p className="text-sm text-muted-foreground">Overall</p>
                </div>
                 <div className="p-4 rounded-lg text-center bg-green-500/10">
                    <p className="text-2xl font-bold text-green-600">{attendanceStats.classesAttended}</p>
                    <p className="text-sm text-muted-foreground">Attended</p>
                </div>
                 <div className="p-4 rounded-lg text-center bg-red-500/10">
                    <p className="text-2xl font-bold text-red-600">{attendanceStats.classesMissed}</p>
                    <p className="text-sm text-muted-foreground">Missed</p>
                </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
