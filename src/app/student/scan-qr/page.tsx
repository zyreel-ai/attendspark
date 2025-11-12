'use client';
import DashboardLayout from '@/components/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { QrCode, List, BarChart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { studentKoppulaAnjanData } from '@/lib/profile-data';

export default function ScanQrPage() {
  const attendanceLog = studentKoppulaAnjanData.academics.attendanceLog.slice(0, 10); // Show recent 10
  const attendanceStats = studentKoppulaAnjanData.academics.attendanceStats;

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
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center space-y-4 p-8">
               <div className="w-64 h-64 bg-muted rounded-lg flex items-center justify-center">
                 <p className="text-muted-foreground">Camera feed appears here</p>
               </div>
               <p className="text-sm text-center text-muted-foreground">
                Position the QR code within the frame. <br/> Geofencing is active.
               </p>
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
                        className="px-2 py-1 text-xs rounded-full data-[status=Present]:bg-green-100 data-[status=Present]:text-green-800 data-[status=Absent]:bg-red-100 data-[status=Absent]:text-red-800"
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
