'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { QrCode, List, BarChart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { studentKoppulaAnjanData } from '@/lib/profile-data';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import React, { useState, useRef, useEffect } from 'react';
import jsQR from 'jsqr';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs, doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


export default function ScanQrPage() {
  const attendanceLog = studentKoppulaAnjanData.academics.attendanceLog.slice(0, 10);
  const attendanceStats = studentKoppulaAnjanData.academics.attendanceStats;
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  useEffect(() => {
    const getCameraPermission = async () => {
      try {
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
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    let animationFrameId: number;

    const tick = async () => {
      if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA && canvasRef.current) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        
        if (ctx && user && firestore) {
          canvas.height = video.videoHeight;
          canvas.width = video.videoWidth;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert",
          });

          if (code) {
            // Stop the camera and animation frame immediately
            if (video.srcObject) {
                (video.srcObject as MediaStream).getTracks().forEach(track => track.stop());
            }
            cancelAnimationFrame(animationFrameId);

            const qrCodeValue = code.data;
            const classesRef = collection(firestore, 'classes');
            const q = query(classesRef, where("qrCodeValue", "==", qrCodeValue));
            const querySnapshot = await getDocs(q);

            if (querySnapshot.empty) {
                toast({ variant: "destructive", title: "Invalid QR Code" });
                // Optionally restart scanner
                return;
            }
            
            const classDoc = querySnapshot.docs[0];
            const classId = classDoc.id;

            // Check for duplicate attendance
            const attendanceRef = doc(firestore, `classes/${classId}/attendance`, user.id);
            const attendanceSnap = await getDoc(attendanceRef);

            if (attendanceSnap.exists()) {
                toast({ title: "Attendance Already Marked" });
                return;
            }
            
            const attendanceData = {
                name: user.name,
                rollNumber: user.rollNumber,
                timestamp: serverTimestamp(),
            };

            // Mark attendance
            setDoc(attendanceRef, attendanceData)
              .then(() => {
                toast({ title: "Attendance Marked Successfully!" });
              })
              .catch(() => {
                const permissionError = new FirestorePermissionError({
                  path: attendanceRef.path,
                  operation: 'create',
                  requestResourceData: attendanceData
                });
                errorEmitter.emit('permission-error', permissionError);
              });
          }
        }
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    if (hasCameraPermission) {
        animationFrameId = requestAnimationFrame(tick);
    } 

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [hasCameraPermission, user, firestore, toast, router]);


  return (
    <DashboardLayout title="Attendance Portal" allowedRoles={['student']} showBackButton>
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
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center space-y-4 p-4 md:p-8">
               <div className="w-full max-w-sm aspect-square bg-muted rounded-lg flex items-center justify-center overflow-hidden relative">
                 <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
                 <canvas ref={canvasRef} className="hidden" />

                 {hasCameraPermission === false && (
                    <Alert variant="destructive" className="m-4">
                        <AlertTitle>Camera Access Denied</AlertTitle>
                        <AlertDescription>Please enable camera permissions in your browser settings to use the scanner.</AlertDescription>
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
