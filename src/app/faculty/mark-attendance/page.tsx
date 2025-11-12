'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { useUser } from '@/firebase/auth/use-user';
import { useState, useEffect } from 'react';
import QRCode from 'qrcode.react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp, query, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { useForm, Controller } from 'react-hook-form';
import type { WithId } from '@/firebase';

type AttendanceRecord = {
  name: string;
  rollNumber: string;
  timestamp: any;
};

export default function MarkAttendancePage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { control, handleSubmit, watch } = useForm({
    defaultValues: {
      subjectName: '',
      department: '',
      year: '',
      section: '',
    }
  });

  const [qrCodeValue, setQrCodeValue] = useState<string | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const onSubmit = async (data: any) => {
    if (!user || !firestore) return;

    const uniqueString = `${data.department}_${data.year}${data.section}_${data.subjectName}_${Date.now()}`;
    
    try {
      const docRef = await addDoc(collection(firestore, 'classes'), {
        facultyId: user.id,
        subjectName: data.subjectName,
        department: data.department,
        year: data.year,
        section: data.section,
        qrCodeValue: uniqueString,
        createdAt: serverTimestamp(),
      });

      setActiveSessionId(docRef.id);
      setQrCodeValue(uniqueString);
      toast({
        title: 'QR Code Generated',
        description: 'Students can now scan this code to mark their attendance.',
      });

    } catch (error) {
        console.error("Error generating QR code session:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not create attendance session."
        })
    }
  };
  
  const attendanceQuery = useMemoFirebase(() => {
    if (!firestore || !activeSessionId) return null;
    return query(collection(firestore, `classes/${activeSessionId}/attendance`));
  }, [firestore, activeSessionId]);
  
  const { data: attendanceList, isLoading } = useCollection<AttendanceRecord>(attendanceQuery);


  return (
    <DashboardLayout title="Mark Attendance" allowedRoles={['faculty']} showBackButton>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Generate Attendance QR</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Controller
                    name="subjectName"
                    control={control}
                    rules={{ required: "Subject name is required" }}
                    render={({ field, fieldState }) => (
                        <div>
                            <Label htmlFor="subjectName">Subject Name</Label>
                            <Input id="subjectName" placeholder="e.g., Artificial Intelligence" {...field} />
                            {fieldState.error && <p className="text-sm text-destructive mt-1">{fieldState.error.message}</p>}
                        </div>
                    )}
                />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                 <Controller
                    name="department"
                    control={control}
                     rules={{ required: "Department is required" }}
                    render={({ field, fieldState }) => (
                        <div className="space-y-1">
                            <Label>Department</Label>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <SelectTrigger> <SelectValue placeholder="Select..." /> </SelectTrigger>
                                <SelectContent> <SelectItem value="CSE">CSE</SelectItem> <SelectItem value="ECE">ECE</SelectItem> <SelectItem value="EEE">EEE</SelectItem> <SelectItem value="MECH">MECH</SelectItem> <SelectItem value="CIVIL">CIVIL</SelectItem> </SelectContent>
                            </Select>
                            {fieldState.error && <p className="text-sm text-destructive mt-1">{fieldState.error.message}</p>}
                        </div>
                    )}
                 />
                 <Controller
                    name="year"
                    control={control}
                     rules={{ required: "Year is required" }}
                    render={({ field, fieldState }) => (
                       <div className="space-y-1">
                            <Label>Year</Label>
                           <Select onValueChange={field.onChange} defaultValue={field.value}>
                               <SelectTrigger> <SelectValue placeholder="Select..." /> </SelectTrigger>
                               <SelectContent> <SelectItem value="1st">1st</SelectItem> <SelectItem value="2nd">2nd</SelectItem> <SelectItem value="3rd">3rd</SelectItem> <SelectItem value="4th">4th</SelectItem> </SelectContent>
                           </Select>
                            {fieldState.error && <p className="text-sm text-destructive mt-1">{fieldState.error.message}</p>}
                        </div>
                    )}
                 />
                 <Controller
                    name="section"
                    control={control}
                     rules={{ required: "Section is required" }}
                    render={({ field, fieldState }) => (
                       <div className="space-y-1">
                           <Label>Section</Label>
                           <Select onValueChange={field.onChange} defaultValue={field.value}>
                               <SelectTrigger> <SelectValue placeholder="Select..." /> </SelectTrigger>
                               <SelectContent> <SelectItem value="A">A</SelectItem> <SelectItem value="B">B</SelectItem> <SelectItem value="C">C</SelectItem> </SelectContent>
                           </Select>
                            {fieldState.error && <p className="text-sm text-destructive mt-1">{fieldState.error.message}</p>}
                        </div>
                    )}
                 />
              </div>
              <Button type="submit" disabled={!!qrCodeValue}>
                {qrCodeValue ? 'Session Active' : 'Generate QR'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {qrCodeValue && (
          <div className="space-y-6">
            <Card>
                <CardHeader>
                <CardTitle>Scan QR Code to Mark Attendance</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center p-8">
                <div className="rounded-lg border bg-white p-4">
                    <QRCode value={qrCodeValue} size={256} />
                </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Live Attendance ({attendanceList?.length || 0})</CardTitle>
                    <CardDescription>Students who have successfully scanned the code.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading && <p>Loading attendance...</p>}
                    {!isLoading && attendanceList && attendanceList.length === 0 && (
                        <p className="text-sm text-muted-foreground">No students have marked their attendance yet.</p>
                    )}
                    {attendanceList && attendanceList.length > 0 && (
                        <ul className="space-y-2">
                        {attendanceList.map((student: WithId<AttendanceRecord>) => (
                            <li key={student.id} className="flex justify-between items-center text-sm p-2 border-b">
                                <span>{student.name}</span>
                                <span className="text-muted-foreground">{student.rollNumber}</span>
                            </li>
                        ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
          </div>
        )}
        
      </div>
    </DashboardLayout>
  );
}
