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
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { CheckCircle, Loader2, Mic, XCircle } from 'lucide-react';
import { toast } from 'sonner';

interface Class {
    id: string;
    subject: string;
    courseCode: string;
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
  const [antiProxyMode, setAntiProxyMode] = useState<'standard' | 'strict'>('standard');
  const [enableBle, setEnableBle] = useState(false);
  const [gradientQr, setGradientQr] = useState(true);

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
    
    // Reset states on open
    setMicPermission('checking');
    setDeviceBound('checking');
    setTimeSync('checking');

    // --- Perform Pre-start Validations ---

    // 1. Microphone Check
    navigator.permissions.query({ name: 'microphone' as PermissionName }).then((permissionStatus) => {
        setMicPermission(permissionStatus.state === 'granted' ? 'ok' : 'error');
    }).catch(() => setMicPermission('error'));

    // 2. Mock Device Binding Check
    setTimeout(() => setDeviceBound('ok'), 500);

    // 3. Mock Time Sync Check
    setTimeout(() => setTimeSync('ok'), 800);

  }, [isOpen]);

  const isStrictButMicDenied = antiProxyMode === 'strict' && micPermission === 'error';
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
        mode: antiProxyMode
    });
    router.push(`/faculty/attendance?${params.toString()}`);
  };
  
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
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Start Secure Session</DialogTitle>
          <DialogDescription>
            Configure and start a new attendance session for {classData.subject} ({classData.courseCode}).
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
                        <Label htmlFor="mode">Anti-Proxy Mode</Label>
                        <Select value={antiProxyMode} onValueChange={(v) => setAntiProxyMode(v as any)}>
                            <SelectTrigger id="mode">
                                <SelectValue placeholder="Select mode" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="standard">Standard</SelectItem>
                                <SelectItem value="strict">Strict (Ultrasonic)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                        <Label>Enable BLE Ping</Label>
                        <p className="text-xs text-muted-foreground">Optional proximity layer.</p>
                    </div>
                    <Switch checked={enableBle} onCheckedChange={setEnableBle} />
                </div>
                 <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                        <Label>Gradient QR Animation</Label>
                        <p className="text-xs text-muted-foreground">For visual flair.</p>
                    </div>
                    <Switch checked={gradientQr} onCheckedChange={setGradientQr} />
                </div>
            </div>

            {/* Validations */}
            <div className="space-y-4 pt-4">
                <h4 className="text-sm font-medium text-muted-foreground">Pre-start Validations</h4>
                <div className="space-y-2 rounded-lg border p-3">
                    <ValidationItem status={deviceBound} label="Device is bound" />
                    <ValidationItem status={timeSync} label="Local time is synced" />
                    <ValidationItem status={micPermission} label="Microphone access granted" />
                </div>
            </div>
            
            {isStrictButMicDenied && (
                <Alert variant="destructive">
                    <Mic className="h-4 w-4" />
                    <AlertTitle>Microphone Access Required</AlertTitle>
                    <AlertDescription>
                        Strict mode requires microphone access to emit ultrasonic sound. Please grant permission in your browser settings.
                    </AlertDescription>
                </Alert>
            )}

        </div>
        
        {/* Footer */}
        <DialogFooter>
          <Button variant="ghost" onClick={handleCancel} disabled={isStarting}>Cancel</Button>
          <Button onClick={handleStartSession} disabled={!canStart || isStarting}>
            {isStarting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Starting...</> : 'Start Live Session'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
