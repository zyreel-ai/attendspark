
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

interface Class {
    id: string;
    subject: string;
    courseCode: string;
    mode?: "qr-only" | "qr+ultrasonic" | "ultrasonic-only";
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
  
  // Config state
  const [duration, setDuration] = useState('10');
  const [attendanceMode, setAttendanceMode] = useState<Class['mode']>('qr+ultrasonic');

  // Validation state
  const [micPermission, setMicPermission] = useState<ValidationStatus>('checking');
  const [deviceBound, setDeviceBound] = useState<ValidationStatus>('checking');
  const [timeSync, setTimeSync] = useState<ValidationStatus>('checking');
  const [isStarting, setIsStarting] = useState(false);


  useEffect(() => {
    if (!isOpen) {
        setIsStarting(false);
        return;
    }

    if (classData?.mode) {
        setAttendanceMode(classData.mode);
    } else {
        setAttendanceMode('qr+ultrasonic');
    }
    
    // Reset states on open
    setMicPermission('checking');
    setDeviceBound('checking');
    setTimeSync('checking');

    // --- Perform Pre-start Validations ---

    // 1. Microphone Check
    if (attendanceMode?.includes('ultrasonic')) {
        navigator.permissions.query({ name: 'microphone' as PermissionName }).then((permissionStatus) => {
            setMicPermission(permissionStatus.state === 'granted' ? 'ok' : 'error');
        }).catch(() => setMicPermission('error'));
    } else {
        setMicPermission('ok'); // Not needed for QR-only
    }

    // 2. Mock Device Binding Check
    setTimeout(() => setDeviceBound('ok'), 500);

    // 3. Mock Time Sync Check
    setTimeout(() => setTimeSync('ok'), 800);

  }, [isOpen, attendanceMode, classData]);

  const isStrictButMicDenied = !!attendanceMode?.includes('ultrasonic') && micPermission === 'error';
  const validationsComplete = micPermission !== 'checking' && deviceBound !== 'checking' && timeSync !== 'checking';
  const canStart = validationsComplete && !isStrictButMicDenied;

  if (!classData) return null;

  const handleStartSession = () => {
    setIsStarting(true);
    toast.info("Starting secure session...");
    
    const params = new URLSearchParams({
        classId: classData.id,
        subject: classData.subject,
        courseCode: classData.courseCode,
        duration: duration,
        mode: attendanceMode || 'qr+ultrasonic'
    });
    router.push(`/faculty/attendance?${params.toString()}`);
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

  const ValidationItem = ({ status, label }: { status: ValidationStatus, label: string }) => (
    <div className="flex items-center justify-between text-sm">
        <p>{label}</p>
        {status === 'checking' && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        {status === 'ok' && <CheckCircle className="h-4 w-4 text-green-500" />}
        {status === 'error' && <XCircle className="h-4 w-4 text-red-500" />}
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if(!isStarting) onOpenChange(open)}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Start Attendance Session</DialogTitle>
          <DialogDescription>
            Configure and start a new session for {classData.subject} ({classData.courseCode}).
          </DialogDescription>
        </DialogHeader>
        
        {/* Main Content */}
        <div className="space-y-4 py-2">
            
            {/* Options */}
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="duration">Session Duration</Label>
                        <Select value={duration} onValueChange={setDuration}>
                            <SelectTrigger id="duration">
                                <SelectValue placeholder="Select duration" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="5">5 minutes</SelectItem>
                                <SelectItem value="10">10 minutes</SelectItem>
                                <SelectItem value="15">15 minutes</SelectItem>
                                <SelectItem value="20">20 minutes</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="mode">Attendance Mode</Label>
                        <Select value={attendanceMode} onValueChange={(v) => setAttendanceMode(v as any)}>
                            <SelectTrigger id="mode">
                                <SelectValue placeholder="Select mode" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="qr+ultrasonic">Hybrid (QR + Ultrasonic)</SelectItem>
                                <SelectItem value="qr-only">QR Only</SelectItem>
                                <SelectItem value="ultrasonic-only">Ultrasonic Only</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* Validations */}
            <div className="space-y-4 pt-4">
                <h4 className="text-sm font-medium text-muted-foreground">Pre-start Validations</h4>
                <div className="space-y-2 rounded-lg border p-3">
                    <ValidationItem status={deviceBound} label="Device is bound" />
                    <ValidationItem status={timeSync} label="Local time is synced" />
                    {attendanceMode?.includes('ultrasonic') && <ValidationItem status={micPermission} label="Microphone access granted" />}
                </div>
            </div>
            
            {isStrictButMicDenied && (
                <Alert variant="destructive">
                    <Mic className="h-4 w-4" />
                    <AlertTitle>Microphone Access Required</AlertTitle>
                    <AlertDescription>
                        This mode requires microphone access to emit ultrasonic sound. Please grant permission in your browser settings.
                    </AlertDescription>
                </Alert>
            )}

        </div>
        
        {/* Footer */}
        <DialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:grid-cols-none sm:justify-between">
          <Button variant="secondary" onClick={handleManualEntry} disabled={isStarting}>
            Manual Entry
          </Button>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={handleCancel} disabled={isStarting}>Cancel</Button>
            <Button onClick={handleStartSession} disabled={!canStart || isStarting}>
                {isStarting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Starting...</> : 'Start Live Session'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

    