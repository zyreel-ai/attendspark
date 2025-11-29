
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { CheckCircle, Loader2, Mic, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useAuth } from '@/firebase';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    mode?: "qr-only" | "qr+ultrasonic" | "ultrasonic-only";
    roomId: string; // Assuming room is mandatory for a class
}

interface StartSessionDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  classData: Class | null;
}

type ValidationStatus = 'checking' | 'ok' | 'error';

export function StartSessionDialog({ 
    isOpen, 
    onOpenChange, 
    classData, 
}: StartSessionDialogProps) {
  const router = useRouter();
  const functions = getFunctions();
  const { user } = useAuth();
  
  // Config state
  const [duration, setDuration] = useState('10');
  
  // Validation state
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
        setIsStarting(false);
        return;
    }
  }, [isOpen]);

  if (!classData) return null;

  const handleStartSession = async () => {
    if (!user) {
        toast.error("You must be logged in to start a session.");
        return;
    }

    setIsStarting(true);
    toast.info("Starting secure session...");
    
    try {
        const startSession = httpsCallable(functions, "startSession");
        const res: any = await startSession({ 
            scheduleId: classData.id, 
            roomId: classData.roomId, 
            ttlSeconds: parseInt(duration, 10) * 60 
        });
        const { sessionId } = res.data;
        
        toast.success("Session created successfully! Redirecting...");

        // Redirect to the live session page
        router.push(`/faculty/attendance/session?sessionId=${sessionId}`);

    } catch (e: any) {
        console.error("Error starting session:", e);
        toast.error(`Failed to start session: ${e.message}`);
        setIsStarting(false);
    }
  };

  const handleManualEntry = () => {
    setIsStarting(true);
    toast.info("Opening manual attendance sheet...");

    const params = new URLSearchParams({
        classId: classData.id,
        subject: classData.subject,
        courseCode: classData.courseCode,
    });
    router.push(`/faculty/manual-attendance?${params.toString()}`);
  }
  
  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if(!isStarting) onOpenChange(open)}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Start Attendance Session</DialogTitle>
          <DialogDescription>
            Configure and start a new session for {classData.subject} ({classData.courseCode}).
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-2">
            <div className="space-y-2">
                <Label htmlFor="duration">Session Duration</Label>
                <Select value={duration} onValueChange={setDuration} disabled={isStarting}>
                    <SelectTrigger id="duration">
                        <SelectValue placeholder="Select duration" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="2">2 minutes</SelectItem>
                        <SelectItem value="5">5 minutes</SelectItem>
                        <SelectItem value="10">10 minutes</SelectItem>
                        <SelectItem value="15">15 minutes</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <p className="text-xs text-muted-foreground pt-2">
                The session will be created securely on the server. You will be redirected to the live session panel.
            </p>
        </div>
        
        <DialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:grid-cols-none sm:justify-between">
          <Button variant="secondary" onClick={handleManualEntry} disabled={isStarting}>
            Manual Entry
          </Button>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={handleCancel} disabled={isStarting}>Cancel</Button>
            <Button onClick={handleStartSession} disabled={isStarting}>
                {isStarting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Starting...</> : 'Start Live Session'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
